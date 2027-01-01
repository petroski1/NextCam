export type Papel = "admin" | "atendimento" | "producao" | "financeiro" | "cliente";

// O que cada perfil da equipe pode fazer na tela (o banco aplica as mesmas regras).
export const PODE = {
  verValores: (p: Papel) => p !== "producao",
  criarOS: (p: Papel) => p === "admin" || p === "atendimento",
  responderSolicitacao: (p: Papel) => p === "admin" || p === "atendimento",
  mudarStatus: (p: Papel) => p === "admin" || p === "atendimento" || p === "producao",
  cancelarOS: (p: Papel) => p === "admin" || p === "atendimento",
  editarClientes: (p: Papel) => p === "admin" || p === "atendimento" || p === "financeiro",
  financeiro: (p: Papel) => p === "admin" || p === "financeiro",
  verFaturas: (p: Papel) => p === "admin" || p === "financeiro" || p === "atendimento",
  estoque: (p: Papel) => p === "admin" || p === "producao",
  editarPrecos: (p: Papel) => p === "admin",
  admin: (p: Papel) => p === "admin",
};
