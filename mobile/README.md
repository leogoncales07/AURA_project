# AURA — mobile

Aplicação React Native/Expo. As telas e a navegação ficam em `app/`, os componentes em `componentes/`, o tema em `constantes/Theme.js`, o cliente da API e os lembretes em `lib/`, as traduções em `i18n/` e os áudios/imagens em `recursos/`.

## Testar no Expo Go

O fluxo atual usa um telemóvel físico na mesma rede Wi-Fi do computador. Na raiz do projeto, abrir `START_MOBILE.bat`: inicia a API, a build web local e o Metro explicitamente em modo Expo Go, com os endereços da rede local.

Se a API já estiver acessível na rede e quiser iniciar apenas o Metro, executar nesta pasta:

```sh
npm ci
npm run start:go
```

Nesse caso, confirmar os endereços em `.env`. No telemóvel, `localhost` refere-se ao próprio dispositivo. Recarregar o bundle após alterar a configuração; reiniciar o Metro se necessário.

`app.json` e `app.config.js` contêm a configuração Expo. A pasta Android local foi preservada. As alterações de configuração nativa e funcionalidades como áudio em segundo plano precisam de validação posterior numa build própria. Não é necessário publicar nas lojas para realizar esse teste.

Consultar [instalação local](../documentacao/SETUP.md) e [pendências](../documentacao/PROJECT_STATUS.md).

## APK Android para a PAP

O professor confirmou que não é necessário publicar nas lojas. O perfil `school-apk` gera uma aplicação Android independente do Expo Go, instalada diretamente por ficheiro APK. Login, dados e chat continuam a usar a API no computador; Supabase e Gemini precisam de internet.

Na raiz, executar `node scripts/prepare-school-apk.mjs`. O comando identifica o IP Wi-Fi e prepara uma cópia em `tmp/aura-school-apk-*`, com o mobile e os helpers partilhados da web. A cópia não inclui o backend, ambientes privados, dados antigos ou histórico Git. O Android nativo é gerado novamente pelo Expo a partir de `app.json`, para incluir a configuração atual de notificações e New Architecture. O plugin de rede local só autoriza HTTP no perfil escolar.

Após autenticar no Expo, compilar essa cópia com o perfil `school-apk`. Usar `EAS_NO_VCS=1` e `EAS_PROJECT_ROOT` apontado à raiz da cópia, executando o EAS na sua pasta `mobile`. É necessário ter as dependências instaladas para resolver a configuração antes do envio.

Para utilizar o APK, ligar o telemóvel e o computador à mesma rede Wi-Fi e iniciar `START_APK_SERVER.bat` no computador. O telemóvel não precisa do Expo Go nem do Metro. O APK incorpora o IP escolhido na compilação; se o IP ou a rede mudar, preparar e compilar novamente antes da apresentação.

Para uma demonstração em várias redes, usar o mesmo perfil com os endereços HTTPS estáveis da API e das páginas legais. Depois de confirmar que `/health` da API indica `schoolDemo: true`, preparar as fontes na raiz do projeto:

```sh
node scripts/prepare-school-apk.mjs --api-url=https://API_HOST --web-url=https://WEB_HOST
```

O telemóvel precisa de internet. Para distribuir o APK na sala, partilhar um QR code do link de download da build interna e testar a instalação num Android ligado a dados móveis. Ver [demonstração com API alojada](../documentacao/SCHOOL_DEMO_RUNBOOK.md#demonstração-com-api-alojada).

A compilação não substitui o ensaio num Android físico: verificar login, registo de humor/sono, relatórios, áudio com ecrã bloqueado e o botão de teste dos lembretes. O link de recuperação de palavra-passe depende ainda do URL web configurado no backend e autorizado no Supabase; o endereço de loopback do computador não funciona no telemóvel.

O separador Progresso inclui Visão geral, O meu percurso e Relatórios. Usa os mesmos dados e snapshots da web. As funções puras partilhadas ficam em `frontend/src/lib` e são incluídas pelo `metro.config.js`; manter a estrutura completa do repositório. Depois de atualizar esta configuração, reiniciar o Metro com `npm run start:go -- --clear`. Ver [funcionalidades e validação](../documentacao/PROGRESS.md).
