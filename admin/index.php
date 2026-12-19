<?php
session_start();
require_once __DIR__ . '/config.php';

if (!is_dir(UPLOAD_DIR)) {
    mkdir(UPLOAD_DIR, 0755, true);
}

if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

function checkCsrf(): void {
    $token = $_POST['csrf_token'] ?? '';
    if (!hash_equals($_SESSION['csrf_token'] ?? '', $token)) {
        http_response_code(403);
        exit('Token CSRF non valido.');
    }
}

function loadCatalog(string $path): array {
    if (!file_exists($path)) {
        return ['services' => [], 'portfolio' => [], 'subcategories' => []];
    }
    $raw = file_get_contents($path);
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        return ['services' => [], 'portfolio' => [], 'subcategories' => []];
    }
    $decoded['portfolio'] = is_array($decoded['portfolio'] ?? null) ? $decoded['portfolio'] : [];
    $decoded['subcategories'] = is_array($decoded['subcategories'] ?? null) ? $decoded['subcategories'] : [];
    return $decoded;
}

function saveCatalog(string $path, array $data): bool {
    $dir = dirname($path);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        return false;
    }
    return file_put_contents($path, $json . PHP_EOL, LOCK_EX) !== false;
}

function saveUploadedImage(string $fieldName): array {
    if (empty($_FILES[$fieldName]['name']) || ($_FILES[$fieldName]['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        return ['ok' => true, 'path' => '', 'error' => ''];
    }
    if ($_FILES[$fieldName]['error'] !== UPLOAD_ERR_OK) {
        return ['ok' => false, 'path' => '', 'error' => 'Errore durante il caricamento del file.'];
    }
    if (($_FILES[$fieldName]['size'] ?? 0) > 8 * 1024 * 1024) {
        return ['ok' => false, 'path' => '', 'error' => 'File troppo grande (max 8 MB).'];
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($_FILES[$fieldName]['tmp_name']);
    $mimeToExt = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
    ];
    if (!isset($mimeToExt[$mime])) {
        return ['ok' => false, 'path' => '', 'error' => 'Formato non supportato: usa JPG, PNG o WEBP.'];
    }

    $ext = $mimeToExt[$mime];
    $base = preg_replace('/[^a-zA-Z0-9_-]/', '_', pathinfo($_FILES[$fieldName]['name'], PATHINFO_FILENAME));
    $base = trim($base, '_');
    if ($base === '') {
        $base = 'lavoro';
    }
    $fileName = strtolower($base) . '_' . time() . '_' . bin2hex(random_bytes(3)) . '.' . $ext;
    $dest = rtrim(UPLOAD_DIR, '/\\') . '/' . $fileName;

    if (!move_uploaded_file($_FILES[$fieldName]['tmp_name'], $dest)) {
        return ['ok' => false, 'path' => '', 'error' => 'Impossibile spostare il file in img/portfolio/.'];
    }
    return ['ok' => true, 'path' => UPLOAD_URL_PREFIX . $fileName, 'error' => ''];
}

if (isset($_GET['logout'])) {
    $_SESSION = [];
    session_destroy();
    header('Location: index.php');
    exit;
}

$error = '';
$message = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    checkCsrf();
    $action = $_POST['action'] ?? '';

    if ($action === 'login') {
        $pass = $_POST['password'] ?? '';
        if (password_verify($pass, ADMIN_PASS_HASH)) {
            session_regenerate_id(true);
            $_SESSION['cb_admin'] = true;
            header('Location: index.php');
            exit;
        }
        $error = 'Password errata.';
    } elseif (!empty($_SESSION['cb_admin'])) {
        $catalog = loadCatalog(DATA_FILE);

        if ($action === 'add') {
            $afterRes = saveUploadedImage('afterImg');
            $beforeRes = saveUploadedImage('beforeImg');

            if (!$afterRes['ok']) {
                $error = $afterRes['error'];
            } elseif ($afterRes['path'] === '') {
                $error = 'Devi caricare almeno la foto "Dopo / Finale".';
            } elseif (!$beforeRes['ok']) {
                $error = $beforeRes['error'];
            } else {
                $maxId = 1000;
                foreach ($catalog['portfolio'] as $item) {
                    if ((int)($item['id'] ?? 0) > $maxId) {
                        $maxId = (int)$item['id'];
                    }
                }
                $dateVal = trim($_POST['date'] ?? '');
                if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateVal)) {
                    $dateVal = date('Y-m-d');
                }

                $newItem = [
                    'id' => $maxId + 1,
                    'title' => trim($_POST['title'] ?? ''),
                    'model' => trim($_POST['model'] ?? ''),
                    'category' => trim($_POST['category'] ?? 'moto-stradali'),
                    'date' => $dateVal,
                    'notes' => trim($_POST['notes'] ?? ''),
                    'beforeImg' => $beforeRes['path'],
                    'afterImg' => $afterRes['path'],
                ];

                array_unshift($catalog['portfolio'], $newItem);
                if (saveCatalog(DATA_FILE, $catalog)) {
                    $message = 'Lavoro #' . $newItem['id'] . ' pubblicato.';
                } else {
                    $error = 'Errore di scrittura su data.json (controlla i permessi).';
                }
            }
        } elseif ($action === 'delete') {
            $delId = (int)($_POST['id'] ?? 0);
            $catalog['portfolio'] = array_values(array_filter(
                $catalog['portfolio'],
                fn($item) => (int)($item['id'] ?? 0) !== $delId
            ));
            if (saveCatalog(DATA_FILE, $catalog)) {
                $message = 'Lavoro #' . $delId . ' rimosso dal catalogo.';
            } else {
                $error = 'Errore durante il salvataggio di data.json.';
            }
        }
    }
}

$isLogged = !empty($_SESSION['cb_admin']);
$catalog = $isLogged ? loadCatalog(DATA_FILE) : ['portfolio' => [], 'subcategories' => []];
$cats = array_values(array_filter($catalog['subcategories'], fn($c) => ($c['id'] ?? '') !== 'tutti'));
?>
<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ColorBike Admin</title>
  <style>
    body { background:#09090B; color:#F4F4F5; font-family:Inter,system-ui,sans-serif; margin:0; padding:24px; }
    .box { max-width:920px; margin:0 auto; background:#121216; border:1px solid #27272A; padding:24px; border-radius:8px; }
    h1,h2 { margin-top:0; }
    label { display:block; font-size:13px; color:#A1A1AA; margin-top:12px; }
    input,select,textarea { width:100%; box-sizing:border-box; padding:10px; margin-top:4px; background:#09090B; color:#fff; border:1px solid #3F3F46; border-radius:6px; }
    button { margin-top:16px; padding:10px 18px; background:#E11D48; color:#fff; border:none; border-radius:6px; font-weight:700; cursor:pointer; }
    .btn-del { margin:0; background:#27272A; }
    .msg { padding:10px 12px; border-radius:6px; margin-bottom:16px; background:#14532D; color:#DCFCE7; }
    .err { padding:10px 12px; border-radius:6px; margin-bottom:16px; background:#7F1D1D; color:#FEE2E2; }
    .row { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
    .item { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 0; border-bottom:1px solid #27272A; }
    .item img { width:76px; height:56px; object-fit:cover; border-radius:4px; background:#09090B; }
    .top { display:flex; justify-content:space-between; align-items:center; }
    a { color:#F43F5E; text-decoration:none; }
    @media (max-width:640px) { .row { grid-template-columns:1fr; } }
  </style>
</head>
<body>
<div class="box">
  <?php if (!$isLogged): ?>
    <h1>ColorBike // Admin</h1>
    <?php if ($error): ?><div class="err"><?= htmlspecialchars($error) ?></div><?php endif; ?>
    <form method="post">
      <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>">
      <input type="hidden" name="action" value="login">
      <label>Password Admin</label>
      <input type="password" name="password" required autofocus>
      <button type="submit">ACCEDI</button>
    </form>
  <?php else: ?>
    <div class="top">
      <h1>Gestione Portfolio</h1>
      <a href="?logout=1">Esci</a>
    </div>
    <?php if ($message): ?><div class="msg"><?= htmlspecialchars($message) ?></div><?php endif; ?>
    <?php if ($error): ?><div class="err"><?= htmlspecialchars($error) ?></div><?php endif; ?>

    <form method="post" enctype="multipart/form-data">
      <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>">
      <input type="hidden" name="action" value="add">

      <label>Titolo Lavoro *</label>
      <input type="text" name="title" placeholder="Es. Ducati Monster — Verniciatura Rosso Corsa" required>

      <div class="row">
        <div>
          <label>Modello *</label>
          <input type="text" name="model" placeholder="Es. Ducati Monster" required>
        </div>
        <div>
          <label>Categoria *</label>
          <select name="category" required>
            <?php foreach ($cats as $c): ?>
              <option value="<?= htmlspecialchars($c['id']) ?>"><?= htmlspecialchars($c['label']) ?></option>
            <?php endforeach; ?>
          </select>
        </div>
      </div>

      <div class="row">
        <div>
          <label>Data</label>
          <input type="date" name="date" value="<?= date('Y-m-d') ?>">
        </div>
        <div>
          <label>Foto Dopo / Finale * (JPG, PNG, WEBP)</label>
          <input type="file" name="afterImg" accept="image/jpeg,image/png,image/webp" required>
        </div>
      </div>

      <label>Foto Prima (Opzionale, per slider Prima/Dopo)</label>
      <input type="file" name="beforeImg" accept="image/jpeg,image/png,image/webp">

      <label>Descrizione / Note</label>
      <textarea name="notes" rows="3"></textarea>

      <button type="submit">PUBBLICA LAVORO</button>
    </form>

    <h2 style="margin-top:32px;">Lavori Pubblicati (<?= count($catalog['portfolio']) ?>)</h2>
    <?php foreach ($catalog['portfolio'] as $item): ?>
      <div class="item">
        <div style="display:flex;align-items:center;gap:12px;">
          <img src="../<?= htmlspecialchars($item['afterImg'] ?? '') ?>" alt="">
          <div>
            <strong><?= htmlspecialchars($item['title'] ?? '') ?></strong><br>
            <small style="color:#A1A1AA;">
              #<?= (int)($item['id'] ?? 0) ?> • <?= htmlspecialchars($item['category'] ?? '') ?> • <?= htmlspecialchars($item['date'] ?? '') ?>
            </small>
          </div>
        </div>
        <form method="post" onsubmit="return confirm('Eliminare questo lavoro?');">
          <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>">
          <input type="hidden" name="action" value="delete">
          <input type="hidden" name="id" value="<?= (int)($item['id'] ?? 0) ?>">
          <button type="submit" class="btn-del">Elimina</button>
        </form>
      </div>
    <?php endforeach; ?>
  <?php endif; ?>
</div>
</body>
</html>