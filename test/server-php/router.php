<?php

declare(strict_types=1);

/**
 * @copyright 2010-2027 Blackcube - Philippe Gaultier
 * @license https://www.blackcube.io/license
 * @link https://www.blackcube.io
 */

/**
 * THE PHP SERVER OF THE TESTS OF @blackcube/aurelia-webauthn — blackcube/webauthn (from Packagist) behind the four
 * routes the ceremonies call, written as an application writes them: the sample `PasskeyCeremonies` and
 * `PasskeyMiddleware` of the package, under the built-in server of PHP (`php -S`), started by
 * `test/global-setup.ts`. No mock: the options, the verifications, the single-use challenges and the stored keys are
 * the ones of the package. The keys live in a SQLite file and the challenges in a file cache, both under the
 * temporary directory, so that they outlive the request as in an application; `POST /reset` empties them.
 *
 * The page of the tests is served elsewhere (the server of Vitest): the requests are cross-origin, answered with
 * CORS, and the origin the browser signs is the one of the page, read from the Origin header. The signed-in user of
 * the account routes is 42.
 */

use App\Middlewares\PasskeyMiddleware;
use App\Migrations\M000000000000CreatePasskeys;
use App\Services\PasskeyCeremonies;
use Blackcube\Webauthn\PasskeyChallenges;
use Blackcube\Webauthn\Webauthn;
use Blackcube\Webauthn\WebauthnConfig;
use HttpSoft\Message\ResponseFactory;
use HttpSoft\ServerRequest\ServerRequestCreator;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;
use Psr\Log\NullLogger;
use Yiisoft\Cache\File\FileCache;
use Yiisoft\Db\Cache\SchemaCache;
use Yiisoft\Db\Connection\ConnectionProvider;
use Yiisoft\Db\Migration\Informer\NullMigrationInformer;
use Yiisoft\Db\Migration\Migrator;
use Yiisoft\Db\Sqlite\Connection;
use Yiisoft\Db\Sqlite\Driver;
use Yiisoft\Session\Session;

require __DIR__ . '/vendor/autoload.php';
require_once __DIR__ . '/vendor/blackcube/webauthn/samples/Migrations/M000000000000CreatePasskeys.php';
require_once __DIR__ . '/vendor/blackcube/webauthn/samples/Models/Passkey.php';
require_once __DIR__ . '/vendor/blackcube/webauthn/samples/Services/PasskeyCeremonies.php';
require_once __DIR__ . '/vendor/blackcube/webauthn/samples/Middlewares/PasskeyMiddleware.php';

const OWNER_ID = 42;
const OWNER_NAME = 'owner@webauthn.test';

/**
 * A header of the request, whatever its case; null when absent.
 */
function requestHeader(string $name): ?string
{
    $found = null;
    foreach (getallheaders() as $headerName => $headerValue) {
        if (strtolower($headerName) === strtolower($name)) {
            $found = $headerValue;
        }
    }
    return $found;
}

function base64UrlEncode(string $bytes): string
{
    return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '=');
}

/**
 * The directory of the data of the tests: the SQLite base and the file cache.
 */
function dataDirectory(): string
{
    $directory = sys_get_temp_dir() . '/aurelia-webauthn-tests';
    if (is_dir($directory) === false) {
        mkdir($directory, 0777, true);
    }
    return $directory;
}

/**
 * The SQLite base, with the passkeys table of the sample migration played once.
 */
function connection(): Connection
{
    $connection = new Connection(new Driver('sqlite:' . dataDirectory() . '/passkeys.sqlite'), new SchemaCache(new FileCache(dataDirectory() . '/schema')));
    ConnectionProvider::set($connection);
    $migrator = new Migrator($connection, new NullMigrationInformer());
    $createPasskeys = new M000000000000CreatePasskeys();
    $appliedMigrations = $migrator->getHistory();
    if (isset($appliedMigrations[M000000000000CreatePasskeys::class]) === false) {
        $migrator->up($createPasskeys);
    }
    return $connection;
}

/**
 * The JSON answer, with the CORS headers of the page of the tests.
 */
function answer(ResponseInterface $response, mixed $body = null): ResponseInterface
{
    $answered = $response
        ->withHeader('Access-Control-Allow-Origin', requestHeader('Origin') ?? '*')
        ->withHeader('Access-Control-Allow-Credentials', 'true');
    if ($body !== null) {
        $answered = $answered->withHeader('Content-Type', 'application/json');
        $answered->getBody()->write(json_encode($body, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES));
    }
    return $answered;
}

function emit(ResponseInterface $response): void
{
    http_response_code($response->getStatusCode());
    foreach ($response->getHeaders() as $name => $values) {
        foreach ($values as $value) {
            header($name . ': ' . $value, false);
        }
    }
    echo (string) $response->getBody();
}

$responseFactory = new ResponseFactory();
$request = ServerRequestCreator::createFromGlobals();
$path = $request->getUri()->getPath();
$method = $request->getMethod();

if ($method === 'OPTIONS') {
    $response = answer($responseFactory->createResponse(204))
        ->withHeader('Access-Control-Allow-Methods', requestHeader('Access-Control-Request-Method') ?? 'POST')
        ->withHeader('Access-Control-Allow-Headers', requestHeader('Access-Control-Request-Headers') ?? '');
} else {
    $rawBody = (string) $request->getBody();
    if ($rawBody !== '') {
        $request = $request->withParsedBody(json_decode($rawBody, true, 512, JSON_THROW_ON_ERROR));
    }
    $connection = connection();
    $webauthnConfig = new WebauthnConfig('localhost', requestHeader('Origin'));
    $webauthn = new Webauthn($webauthnConfig, new NullLogger());
    $passkeyChallenges = new PasskeyChallenges(new FileCache(dataDirectory() . '/challenges'), new Session(), $webauthnConfig);
    $passkeyCeremonies = new PasskeyCeremonies($webauthn, $passkeyChallenges);
    $body = $request->getParsedBody();
    $userHandle = base64UrlEncode((string) OWNER_ID);

    $response = match ($path) {
        '/reset' => (static function () use ($responseFactory, $connection): ResponseInterface {
            $connection->createCommand()->delete('{{%passkeys}}')->execute();
            (new FileCache(dataDirectory() . '/challenges'))->clear();
            return answer($responseFactory->createResponse(200), [
                'reset' => true,
            ]);
        })(),

        '/account/passkeys/challenge' => (static function () use ($responseFactory, $passkeyCeremonies, $userHandle, $request): ResponseInterface {
            return answer($responseFactory->createResponse(200), $passkeyCeremonies->enrolOptions(OWNER_ID, $userHandle, OWNER_NAME, 'Owner', $request));
        })(),

        '/account/passkeys' => (static function () use ($responseFactory, $passkeyCeremonies, $body, $request): ResponseInterface {
            $response = answer($responseFactory->createResponse(422), [
                'refused' => true,
            ]);
            $passkey = $passkeyCeremonies->enrol(OWNER_ID, $body, $request);
            if ($passkey !== null) {
                $response = answer($responseFactory->createResponse(200), [
                    'id' => $passkey->getId(),
                    'name' => $passkey->getName(),
                ]);
            }
            return $response;
        })(),

        '/auth/passkeys/challenge' => (static function () use ($responseFactory, $passkeyCeremonies, $request): ResponseInterface {
            return answer($responseFactory->createResponse(200), $passkeyCeremonies->loginOptions($request));
        })(),

        '/auth/passkeys/token' => (static function () use ($responseFactory, $passkeyCeremonies, $request): ResponseInterface {
            $signInHandler = new class ($responseFactory) implements RequestHandlerInterface {
                public function __construct(
                    private readonly ResponseFactory $responseFactory,
                ) {
                }

                public function handle(ServerRequestInterface $request): ResponseInterface
                {
                    $passkey = $request->getAttribute('passkey');
                    return answer($this->responseFactory->createResponse(200), [
                        'userId' => $passkey->getOwnerId(),
                        'passkeyId' => $passkey->getId(),
                    ]);
                }
            };
            $passkeyMiddleware = new PasskeyMiddleware($passkeyCeremonies, $responseFactory);
            return answer($passkeyMiddleware->process($request, $signInHandler));
        })(),

        default => answer($responseFactory->createResponse(404)),
    };
}

emit($response);
