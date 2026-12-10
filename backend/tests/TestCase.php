<?php

namespace Tests;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Os testes apagam e recriam as tabelas (RefreshDatabase). Esta trava
     * impede que isso aconteça no banco com os dados reais: a aplicação só
     * sobe nos testes se o banco for PostgreSQL e o nome terminar em "_test".
     */
    public function createApplication(): Application
    {
        $app = parent::createApplication();

        $connection = $app['config']->get('database.default');
        $driver = $app['config']->get("database.connections.{$connection}.driver");
        $database = (string) $app['config']->get("database.connections.{$connection}.database");

        if ($driver !== 'pgsql' || ! str_ends_with($database, '_test')) {
            throw new RuntimeException(
                "Testes recusados: o banco \"{$database}\" ({$driver}) não é um banco de testes PostgreSQL terminado em _test. "
                .'Confira o phpunit.xml e rode php artisan config:clear.'
            );
        }

        return $app;
    }
}
