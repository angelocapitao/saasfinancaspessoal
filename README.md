# Sasfinanças

Aplicação web (PWA) de gestão financeira pessoal construída com **React**, **Vite**, **Tailwind CSS** e **Puter.js** (`puter.kv` e `puter.fs`) no modelo descentralizado **User-Pays** — sem servidor central, sem base de dados externa e sem chaves secretas no código.

## Funcionalidades Ativas

- **Visão Geral**: Saldo duplo (*Dinheiro Digital* vs. *Dinheiro Físico* com toggle), Salvaguarda global, indicador *"Posso Comprar?"*, registo direto por conta/origem e gráficos interativos.
- **Transações**: Histórico editável com eliminação, filtros e sincronização automática.
- **Subscrições & Radar**: Controlo de renovações recorrentes e lembretes Google Calendar.
- **Juros (2,75%)**: Conta remunerada com taxa anual centralizada (`0.0275`), registo de reforços e juros reais recebidos, alertas do Dia 1 e sincronização bidirecional idempotente com o *Dinheiro Digital*.
- **Meta & Poupança**: Objetivo real em euros sem percentagens expostas.
- **Simulador de Subscrições**: Área 100% isolada para simular decisões sem alterar saldos reais.
- **Envelopes Anuais**: Planeamento duplo de renovações anuais em euros sem percentagens.
- **Serviços & Recibos**: Catálogo DigitalAngelo e arquivo de comprovativos via `puter.fs`.
- **Definições & Diagnóstico**: Testes de ligação Puter.js e **Cópia de Segurança / Restauro completo (.json)**.

## Chaves `puter.kv` Utilizadas

| Chave | Conteúdo |
| :--- | :--- |
| `sasfinancas_data` | Perfil, saldos digital/físico, toggle, teto mensal, salvaguarda, transações, metas e orçamentos |
| `da_servicos` | Catálogo de serviços DigitalAngelo |
| `envelopes_anuais_dados` | Envelopes de planos anuais |
| `conta_remunerada_saldo` | Saldo espelho acumulado na conta remunerada (2,75%) |
| `juros_movimentos` | Histórico de reforços e juros reais recebidos (2,75%) |
| `meta_poupanca_real_dados` | Objetivo e registos de Meta & Poupança Real |

> *Nota:* Os botões de diagnóstico criam e apagam de imediato chaves temporárias (`teste_ligacao` e `sasfinancas_diag_probe`).

## Executar Localmente

```bash
npm install
npm run dev
```

Para validar tipos e gerar a build de produção:

```bash
npm run lint
npm run build
```

## Deploy na Vercel (via GitHub)

1. Faça push deste repositório para o GitHub.
2. Na Vercel, clique em **Add New → Project** e importe o repositório.
3. Definições automáticas (Vite):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. **Variáveis de Ambiente**: **nenhuma necessária** — tudo funciona do lado do cliente com a conta Puter de cada utilizador.
5. O ficheiro `vercel.json` incluído já trata o rewrite SPA para `index.html`.

## Backup & Restauro (.json)

Em **Definições & Diagnóstico** (ou no modal de **Perfil**), pode:

- **Exportar Backup (.json)**: descarrega `sasfinancas-backup-AAAA-MM-DD.json` com as 6 chaves do `puter.kv` (com fallback local caso esteja offline).
- **Importar Backup (.json)**: valida a estrutura JSON antes de escrever, pede confirmação com resumo dos dados encontrados e restaura todas as chaves no `puter.kv` e no armazenamento local.
