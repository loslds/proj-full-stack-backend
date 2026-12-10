// Backup do banco em D:\bck-proj-sgv_db (regra de ouro: toda vez que o terminal fechar).
//
//   node scripts/backup-banco.js            faz o backup agora
//   node scripts/backup-banco.js --soltar   dispara em segundo plano e volta na hora
//                                           (usado ao fechar a sessão do Claude Code)
//
// Nenhum backup antigo é apagado. Falhas ficam em D:\bck-proj-sgv_db\falhas.log.

const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const PASTA = process.env.BACKUP_DIR || 'D:/bck-proj-sgv_db';

if (process.argv.includes('--soltar')) {
  spawn(process.execPath, [__filename], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  process.exit(0);
}

function mysqldump() {
  const base = 'C:/Program Files/MySQL';
  for (const versao of fs.existsSync(base) ? fs.readdirSync(base) : []) {
    const exe = `${base}/${versao}/bin/mysqldump.exe`;
    if (fs.existsSync(exe)) return exe;
  }
  return 'mysqldump';
}

try {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;
  const banco = DB_NAME || 'sgv';

  fs.mkdirSync(PASTA, { recursive: true });
  const d = new Date();
  const z = (n) => String(n).padStart(2, '0');
  const quando = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}h${z(d.getMinutes())}m${z(d.getSeconds())}`;
  const arquivo = path.join(PASTA, `backup-${banco}-${quando}.sql`);
  const parcial = `${arquivo}.parcial`;

  execFileSync(
    mysqldump(),
    ['-h', DB_HOST || 'localhost', '-P', DB_PORT || '3306', '-u', DB_USER,
      '--single-transaction', '--routines', '--triggers', '--events', '--hex-blob',
      '--default-character-set=utf8mb4', `--result-file=${parcial}`, banco],
    { env: { ...process.env, MYSQL_PWD: DB_PASSWORD }, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true },
  );

  // só vira .sql o arquivo que o mysqldump terminou
  if (!fs.readFileSync(parcial, 'utf8').slice(-200).includes('Dump completed')) {
    throw new Error('arquivo incompleto');
  }
  fs.renameSync(parcial, arquivo);
  console.log(`Backup gravado: ${arquivo}`);
} catch (erro) {
  const linha = `${new Date().toLocaleString('pt-BR')} - ${erro.stderr?.toString().trim() || erro.message}\n`;
  try {
    fs.appendFileSync(path.join(PASTA, 'falhas.log'), linha);
  } catch {
    // disco D: indisponível: resta o aviso no terminal
  }
  console.error(`Backup NÃO feito: ${linha}`);
  process.exit(1);
}
