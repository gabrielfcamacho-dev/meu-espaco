<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * A API não usa sessão nem token CSRF. Exigir JSON nas requisições que
 * alteram dados garante a proteção: um site de terceiros só consegue enviar
 * JSON para outra origem depois de uma verificação CORS, que está desligada
 * (config/cors.php). Formulários HTML comuns são recusados aqui.
 */
class EnsureJsonRequest
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->isMethodSafe() && ! $request->isJson()) {
            return response()->json(['message' => 'Envie os dados em JSON (Content-Type: application/json).'], 415);
        }

        return $next($request);
    }
}
