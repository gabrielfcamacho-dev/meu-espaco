<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

/**
 * Localização do projeto: Brasil, pt-BR, fuso de São Paulo. Não usa o banco.
 */
class LocalizacaoTest extends TestCase
{
    public function test_usa_idioma_e_fuso_do_brasil(): void
    {
        $this->assertSame('pt_BR', app()->getLocale());
        $this->assertSame('America/Sao_Paulo', config('app.timezone'));
        $this->assertSame('America/Sao_Paulo', date_default_timezone_get());
    }

    public function test_mensagens_de_validacao_saem_em_portugues(): void
    {
        $validator = Validator::make(
            ['title' => '', 'due_date' => '10/12/2026'],
            ['title' => ['required'], 'due_date' => ['date_format:Y-m-d']],
        );

        $this->assertSame('O campo título é obrigatório.', $validator->errors()->first('title'));
        $this->assertSame('O campo prazo deve estar no formato Y-m-d.', $validator->errors()->first('due_date'));
    }

    public function test_resumo_da_validacao_sai_em_portugues(): void
    {
        $validator = Validator::make([], ['title' => ['required'], 'status' => ['required'], 'project_id' => ['required']]);
        $validator->fails();

        $this->assertSame(
            'O campo título é obrigatório. (e mais 2 erros)',
            (new ValidationException($validator))->getMessage(),
        );
    }
}
