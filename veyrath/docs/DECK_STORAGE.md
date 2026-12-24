# Persistência de decks — 0.7.0

localStorage usa a chave veyrath.decks.v1 e um envelope JSON {schema:1,decks:[...]}. Cada registro tem schema 1, format alpha, id UUID (presets com IDs estáveis), name, description opcional, createdAt, updatedAt, main, convergence e featured opcional. Presets contêm a marca interna preset:true, removida na exportação. O catálogo resolve atributos e artes.

Os presets são semeados uma vez quando a chave não existe. O editor mantém uma cópia em memória do último estado salvo. Salvar valida a estrutura e confirma a gravação síncrona antes de atualizar a biblioteca. Falha de gravação preserva a última versão. Ao detectar alterações em outra aba, a gravação é bloqueada e solicita recarga. Dados corrompidos, schemas desconhecidos e IDs duplicados são tratados como erro, permanecem no armazenamento original e permitem consultar os presets em memória. A gravação é bloqueada até recuperação dos dados. Não há migração anterior aplicável; schemas futuros exigirão migração explícita.

A exportação JSON contém apenas metadados e IDs; importação limita o arquivo a 100 KB, rejeita campos inesperados, versões desconhecidas, cartas inválidas e limites excedidos. Gera novo UUID e datas atuais sem sobrescrever registros. Presets não podem ser excluídos ou editados diretamente, mas podem ser inspecionados, exportados e duplicados.

O armazenamento fica vinculado à origem e ao perfil do navegador. Não existe sincronização entre dispositivos. Limpeza dos dados do navegador remove os decks locais; exportação permite backup.
