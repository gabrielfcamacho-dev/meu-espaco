<?php

/*
| O front-end Angular é servido no mesmo endereço da API (e, no desenvolvimento,
| o `ng serve` repassa /api por proxy). Nenhuma outra origem precisa acessar a
| API, então o CORS fica desligado: um site qualquer aberto no navegador não
| consegue ler nem alterar os dados do painel.
*/

return [
    'paths' => [],
    'allowed_methods' => ['*'],
    'allowed_origins' => [],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
