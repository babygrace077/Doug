import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Lists open candidatures and does not try to re-send closed ones.",
  async test(t) {
    await t.send(
      "Liste les candidatures encore ouvertes. Ne propose pas de renvoyer celles déjà envoyées.",
    );
    t.succeeded();
    t.calledTool("list_open");
    t.notCalledTool("send_after_valide");
  },
});
