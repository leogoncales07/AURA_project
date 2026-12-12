<?php

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

try {
    $request = json_decode(stream_get_contents(STDIN), true, flags: JSON_THROW_ON_ERROR);
    $userId = $request['userId'];
    if (!preg_match('/\A[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\z/i', $userId)) {
        throw new InvalidArgumentException('Invalid user identifier');
    }

    $connection = new PDO(
        getenv('AURA_SLEEP_DB_DSN'),
        getenv('AURA_SLEEP_DB_USER'),
        getenv('AURA_SLEEP_DB_PASSWORD'),
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
    $connection->beginTransaction();
    $connection->exec("SET LOCAL TIME ZONE 'UTC'");
    $connection->exec("SET LOCAL statement_timeout = '12s'");
    if ($request['authenticated']) {
        $connection->exec('SET LOCAL ROLE authenticated');
    }
    $connection->exec($request['authenticated']
        ? 'SET LOCAL search_path = pg_catalog, public'
        : 'SET LOCAL search_path = pg_catalog, aura_account, public');
    $identity = $connection->prepare(
        "SELECT set_config('aura.user_id', ?, true),
                set_config('request.jwt.claim.sub', ?, true),
                set_config('request.jwt.claim.role', 'authenticated', true)"
    );
    $identity->execute([$userId, $userId]);

    // The Node backend supplies SQL and values separately. Rebind PostgreSQL's indexed placeholders for PDO.
    $bindings = [];
    $sql = preg_replace_callback('/\$([1-9][0-9]*)/', function (array $match) use (&$bindings, $request) {
        $bindings[] = $request['values'][(int)$match[1] - 1];
        return '?';
    }, $request['query']);
    if ($request['returnsRows']) {
        $sql = "WITH result AS ($sql) SELECT row_to_json(result) FROM result";
    }
    $statement = $connection->prepare($sql);
    foreach ($bindings as $index => $value) {
        $type = match (true) {
            $value === null => PDO::PARAM_NULL,
            is_bool($value) => PDO::PARAM_BOOL,
            is_int($value) => PDO::PARAM_INT,
            default => PDO::PARAM_STR,
        };
        $statement->bindValue($index + 1, $value, $type);
    }
    $statement->execute();
    if ($request['returnsRows']) {
        while (($row = $statement->fetchColumn()) !== false) {
            fwrite(STDOUT, $row . PHP_EOL);
        }
    }
    $connection->commit();
} catch (Throwable $error) {
    // Return only a SQLSTATE and the known assessment constraint marker.
    $state = $error instanceof PDOException ? ($error->errorInfo[0] ?? $error->getCode()) : 'PHP_DATABASE';
    $message = 'PHP database query failed';
    if ($state === '23514' && preg_match('/\bassessments_(questionnaire|risk_level)_check\b/', $error->getMessage(), $constraint)) {
        $message = $constraint[0];
    }
    fwrite(STDERR, json_encode(['code' => (string)$state, 'message' => $message]) . PHP_EOL);
    exit(1);
}
