<?php
// Ontvangt de formulieren van de website en mailt ze door.
// Zet dit bestand in de hoofdmap van de hosting van stukadoorsbedrijfdehaas.nl.
declare(strict_types=1);

const ONTVANGER = 'willemdehaas17@gmail.com';
const AFZENDER  = 'website@stukadoorsbedrijfdehaas.nl'; // moet een adres op het eigen domein zijn
const SITES     = ['https://stukadoorsbedrijfdehaas.nl', 'https://www.stukadoorsbedrijfdehaas.nl', 'https://haas2u-ai.github.io'];
const MAX_FOTOS = 5;
const MAX_BYTES = 10 * 1024 * 1024;

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Vary: Origin');

function klaar(int $status, bool $ok): never {
    http_response_code($status);
    echo json_encode(['ok' => $ok]);
    exit;
}

function tekst(string $naam, int $max = 200): string {
    $waarde = $_POST[$naam] ?? '';
    return is_string($waarde) ? trim(mb_substr(mb_scrub($waarde, 'UTF-8'), 0, $max, 'UTF-8')) : '';
}

function regel(string $naam, int $max = 200): string {
    return preg_replace('/[\x00-\x1F\x7F]+/', ' ', tekst($naam, $max));
}

$herkomst = $_SERVER['HTTP_ORIGIN'] ?? '';
if (!in_array($herkomst, SITES, true)) klaar(403, false);
header("Access-Control-Allow-Origin: $herkomst");
if ($_SERVER['REQUEST_METHOD'] !== 'POST') klaar(405, false);

// Onzichtbaar veld: alleen spamrobots vullen dit in
if (tekst('website') !== '') klaar(200, true);

$telefoon = regel('telefoon', 40);
$email = regel('email');
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) klaar(422, false);
if ($email === '' && strlen(preg_replace('/\D/', '', $telefoon)) < 10) klaar(422, false);

// Hooguit 5 berichten per 10 minuten vanaf hetzelfde adres
$teller = sys_get_temp_dir() . '/formulier-' . hash('sha256', __FILE__ . ($_SERVER['REMOTE_ADDR'] ?? ''));
$eerder = array_filter(explode("\n", (string) @file_get_contents($teller)), fn($t) => (int) $t > time() - 600);
if (count($eerder) >= 5) klaar(429, false);
@file_put_contents($teller, implode("\n", [...$eerder, time()]), LOCK_EX);

$bijlagen = [];
$bytes = 0;
$fotos = $_FILES['fotos'] ?? null;
if ($fotos && is_array($fotos['name'])) {
    if (count($fotos['name']) > MAX_FOTOS) klaar(413, false);
    $soorten = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/heic' => 'heic', 'image/heif' => 'heif'];
    foreach ($fotos['tmp_name'] as $i => $pad) {
        if ($fotos['error'][$i] === UPLOAD_ERR_NO_FILE) continue;
        if ($fotos['error'][$i] !== UPLOAD_ERR_OK || !is_uploaded_file($pad)) klaar(413, false);
        $soort = (new finfo(FILEINFO_MIME_TYPE))->file($pad);
        if (!isset($soorten[$soort])) klaar(415, false);
        $bytes += filesize($pad);
        if ($bytes > MAX_BYTES) klaar(413, false);
        $bijlagen[] = [$soort, 'foto-' . (count($bijlagen) + 1) . '.' . $soorten[$soort], file_get_contents($pad)];
    }
}

$soort = regel('soort') === 'Vraag' ? 'Vraag' : 'Offerteaanvraag';
$plaats = regel('plaats', 100);
$inhoud = "$soort via de website\n\n";
foreach (['Naam' => regel('naam'), 'Plaats van het werk' => $plaats, 'Telefoon' => $telefoon, 'E-mail' => $email, 'Soort werk' => regel('werk', 400), "Foto's" => (string) count($bijlagen)] as $kop => $waarde) {
    $inhoud .= "$kop: " . ($waarde === '' ? '-' : $waarde) . "\n";
}
$inhoud .= "\nBericht:\n" . (tekst('bericht', 5000) ?: '-') . "\n";

$grens = 'deel-' . bin2hex(random_bytes(16));
$mail = "--$grens\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($inhoud));
foreach ($bijlagen as [$type, $naam, $data]) {
    $mail .= "--$grens\r\nContent-Type: $type; name=\"$naam\"\r\nContent-Disposition: attachment; filename=\"$naam\"\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($data));
}
$mail .= "--$grens--\r\n";

$koppen = ['From' => 'Website de Haas <' . AFZENDER . '>', 'MIME-Version' => '1.0', 'Content-Type' => "multipart/mixed; boundary=\"$grens\""];
if ($email !== '') $koppen['Reply-To'] = $email;
mb_internal_encoding('UTF-8');
$onderwerp = mb_encode_mimeheader($soort . ($plaats === '' ? '' : " uit $plaats"), 'UTF-8', 'B', "\r\n");

$gelukt = mail(ONTVANGER, $onderwerp, $mail, $koppen, '-f' . AFZENDER);
klaar($gelukt ? 200 : 500, $gelukt);
