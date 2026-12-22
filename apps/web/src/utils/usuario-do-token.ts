/**
 * O `sub` (id do usuário) do access token JWT, lido sem validar a assinatura: serve só para o Web
 * saber quem está logado (a API valida o token em toda rota). Sem token, malformado ou sem `sub`,
 * devolve `null`. Evita uma ida a `/api/auth/me` só para descobrir o id.
 */
export const usuarioIdDoToken = (accessToken: string | null): string | null => {
  const payload = accessToken?.split('.')[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const { sub } = JSON.parse(atob(base64)) as { sub?: unknown };
    return typeof sub === 'string' && sub !== '' ? sub : null;
  } catch {
    return null;
  }
};
