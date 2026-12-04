/**
 * Redefine a senha de um usuario pelo terminal (ex.: administrador esqueceu a senha).
 * Uso: npm run reset-password -- email@empresa.com NovaSenha123
 * O usuario sera obrigado a trocar a senha no proximo acesso e sera reativado.
 */
import bcrypt from 'bcryptjs';
import { db } from '../src/db/connection.js';
import { passwordRule } from '../src/modules/auth/auth.schemas.js';

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error('Uso: npm run reset-password -- email@empresa.com NovaSenha123');
  process.exit(1);
}
const check = passwordRule.safeParse(password);
if (!check.success) {
  console.error(check.error.issues[0]?.message);
  process.exit(1);
}
const result = db
  .prepare('UPDATE users SET password_hash = ?, must_change_password = 1, active = 1 WHERE email = ?')
  .run(bcrypt.hashSync(password, 12), email.trim().toLowerCase());
console.log(result.changes ? `Senha redefinida para ${email}.` : `Usuário ${email} não encontrado.`);
db.close();
