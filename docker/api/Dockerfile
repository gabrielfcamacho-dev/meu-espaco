# API Laravel (backend/) com Apache em 127.0.0.1:8766.
# Contexto de build: a raiz do projeto (veja docker/compose.yaml).

FROM php:8.5-apache

ENV TZ=America/Sao_Paulo

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl libicu-dev libpq-dev libzip-dev unzip \
    && docker-php-ext-install -j"$(nproc)" intl pdo_pgsql zip \
    && a2enmod rewrite headers \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
COPY docker/api/php.ini "$PHP_INI_DIR/conf.d/zz-meu-espaco.ini"
COPY docker/api/ports.conf /etc/apache2/ports.conf
COPY docker/api/000-default.conf /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html

# Dependências primeiro: o cache desta camada sobrevive a mudanças no código.
COPY backend/composer.json backend/composer.lock ./
RUN composer install \
        --no-dev \
        --no-interaction \
        --no-progress \
        --prefer-dist \
        --no-autoloader \
        --no-scripts

COPY backend/ ./

RUN composer dump-autoload --no-dev --optimize --classmap-authoritative \
    && php artisan package:discover --ansi \
    && chown -R www-data:www-data storage bootstrap/cache

EXPOSE 8766

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD curl -fsS http://127.0.0.1:8766/up || exit 1

CMD ["apache2-foreground"]
