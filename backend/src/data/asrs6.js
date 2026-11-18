// Official patient-facing ASRS v1.1 forms. Preserve the wording, response order and shading.
// https://license.tov.med.nyu.edu/product/asrs6Qscreener
const forms = {
  en: {
    name: 'ASRS v1.1 · Adult ADHD screening (18+)',
    description: 'Check the box that best describes how you have felt and conducted yourself over the past 6 months.',
    questions: [
      'How often do you have trouble wrapping up the final details of a project, once the challenging parts have been done?',
      'How often do you have difficulty getting things in order when you have to do a task that requires organization?',
      'How often do you have problems remembering appointments or obligations?',
      'When you have a task that requires a lot of thought, how often do you avoid or delay getting started?',
      'How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?',
      'How often do you feel overly active and compelled to do things, like you were driven by a motor?'
    ],
    options: [
      'Never',
      'Rarely',
      'Sometimes',
      'Often',
      'Very Often'
    ]
  },
  pt: {
    name: 'ASRS v1.1 · Rastreio de PHDA em adultos (18+)',
    description: 'Por favor, assinale a caixa que melhor descreve como se tem sentido ou comportado nos últimos 6 meses.',
    questions: [
      'Com que frequência sente dificuldade em finalizar os detalhes de um projeto, após terminar as partes mais desafiantes?',
      'Com que frequência sente dificuldade em pôr as coisas em ordem quando tem de executar uma tarefa que exige organização?',
      'Com que frequência sente dificuldade em lembrar-se de compromissos ou obrigações?',
      'Com que frequência evita ou adia uma tarefa que exija muita concentração?',
      'Com que frequência fica inquieto(a) ou mexe repetidamente as mãos e os pés, quando tem de estar sentado(a) durante um longo período de tempo?',
      'Com que frequência se sente excessivamente ativo(a) e compelido(a) a fazer coisas, como se estivesse "ligado(a) à corrente"?'
    ],
    options: [
      'Nunca',
      'Raramente',
      'Algumas vezes',
      'Frequentemente',
      'Muito frequentemente'
    ],
    translationCredit: 'Tradução portuguesa de Mariana Rigueiro Neves, André Ponte, Ana Rodrigues e Gustavo Jesus.'
  },
  es: {
    name: 'ASRS v1.1 · Cribado de TDAH en adultos (18+)',
    description: 'Marque la casilla que mejor describe la manera en que se ha sentido y comportado en los últimos 6 meses.',
    questions: [
      '¿Con qué frecuencia tiene usted dificultad para acabar los detalles finales de un proyecto, una vez que ha terminado con las partes difíciles?',
      '¿Con qué frecuencia tiene usted dificultad para ordenar las cosas cuando está realizando una tarea que requiere organización?',
      '¿Con qué frecuencia tiene usted problemas para recordar citas u obligaciones?',
      'Cuando tiene que realizar una tarea que requiere pensar mucho, ¿con qué frecuencia evita o retrasa empezarla?',
      '¿Con qué frecuencia mueve continuamente o retuerce las manos o los pies cuando tiene que permanecer sentado por mucho tiempo?',
      '¿Con qué frecuencia se siente demasiado activo e impulsado a hacer cosas, como si lo empujase un motor?'
    ],
    options: [
      'Nunca',
      'Rara vez',
      'A veces',
      'A menudo',
      'Muy a menudo'
    ]
  },
  fr: {
    name: 'ASRS v1.1 · Dépistage du TDAH chez l’adulte (18+)',
    description: 'Cochez la case qui décrit le mieux ce que vous avez ressenti et comment vous vous êtes comporté au cours des 6 derniers mois.',
    questions: [
      'A quelle fréquence vous arrive-t-il d\'avoir des difficultés à finaliser les derniers détails d\'un projet une fois que les parties les plus stimulantes ont été faites ?',
      'A quelle fréquence vous arrive-t-il d\'avoir des difficultés à mettre les choses en ordre lorsque vous devez faire quelque chose qui demande de l\'organisation ?',
      'A quelle fréquence vous arrive-t-il d\'avoir des difficultés à vous rappeler vos rendez-vous ou vos obligations ?',
      'Quand vous devez faire quelque chose qui demande beaucoup de réflexion, à quelle fréquence vous arrive-t-il d\'éviter de le faire ou de le remettre à plus tard ?',
      'A quelle fréquence vous arrive-t-il de remuer ou de tortiller les mains ou les pieds lorsque vous devez rester assis pendant une période prolongée ?',
      'A quelle fréquence vous arrive-t-il de vous sentir excessivement actif et contraint de faire quelque chose, comme si vous étiez entraîné malgré vous par un moteur ?'
    ],
    options: [
      'Jamais',
      'Rarement',
      'Quelquefois',
      'Souvent',
      'Très souvent'
    ]
  },
  de: {
    name: 'ASRS v1.1 · ADHS-Screening für Erwachsene (18+)',
    description: 'Markieren Sie das Kästchen, das am besten beschreibt, wie Sie sich in den letzten 6 Monaten gefühlt und sich benommen haben.',
    questions: [
      'Wie oft haben Sie Probleme, die letzten Feinheiten einer Arbeit zum Abschluss zu bringen, nachdem Sie die wesentlichen Punkte erledigt haben?',
      'Wie oft fällt es Ihnen schwer, Dinge in die Reihe zu bekommen, wenn Sie an einer Aufgabe arbeiten, bei der Organisation gefragt ist?',
      'Wie oft haben Sie Probleme, sich an Termine oder Verabredungen zu erinnern?',
      'Wie oft vermeiden Sie oder verzögern Sie, die Aufgabe zu beginnen, wenn Sie vor einer Aufgabe stehen, bei der sehr viel Denkvermögen gefragt ist?',
      'Wie oft sind Ihre Hände bzw. Füße bei langem Sitzen in Bewegung?',
      'Wie oft fühlen Sie sich übermäßig aktiv und verspüren den Drang Dinge zu tun, als ob Sie von einem Motor angetrieben würden?'
    ],
    options: [
      'Niemals',
      'Selten',
      'Manchmal',
      'Oft',
      'Sehr oft'
    ]
  }
};

const shadedFrom = [2, 2, 2, 3, 3, 3];
const attribution = 'The 6-question Adult Self-Report Scale-Version1.1 (ASRS-V1.1) Screener is a subset of the 18-question Adult ADHD Self-Report Scale-Version1.1 (Adult ASRSV1.1) Symptom Checklist. © New York University and the President and Fellows of Harvard College. Lenard Adler, MD and Ronald C. Kessler, PhD.';

export const asrs6 = {
  id: 'ASRS-6',
  ...Object.fromEntries(Object.entries(forms).map(([language, { translationCredit, ...form }]) => [language, {
    ...form,
    options: form.options.map((text, value) => ({ text, value })),
    shadedFrom,
    attribution: translationCredit ? `${attribution} ${translationCredit}` : attribution,
  }])),
};

// The original patient-facing scoring counts responses in the darker cells.
export function scoreAsrs6(answers) {
  const total_score = answers.filter((answer, index) => answer >= shadedFrom[index]).length;
  return { total_score, risk_level: total_score >= 4 ? 'screen_positive' : 'screen_negative' };
}
