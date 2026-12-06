/**
 * Clase base de una habilidad. Cada mascota activa tiene una instancia.
 *
 * Ciclo de vida (lo maneja AbilityController):
 *  - attach()   la mascota pasa a ser la activa (pasivas: aplicar efecto)
 *  - detach()   deja de serlo o se interrumpe (cancelar todo lo que esté en curso)
 *  - activate() se apretó Q y las reglas (cooldown/cargas) lo permiten.
 *               Devuelve { ok, message? }: sólo si ok se consume cooldown/carga.
 *  - update(delta, input)     cada frame mientras está activa
 *  - onSolidContact(block)    la mascota chocó contra un bloque sólido
 *
 * `ctx` = { scene, pet, level, health }
 */
export default class Ability {
  constructor(definition, ctx) {
    this.definition = definition;
    this.params = definition.params ?? {};
    this.ctx = ctx;
  }

  get scene() { return this.ctx.scene; }
  get pet() { return this.ctx.pet; }
  get now() { return this.ctx.scene.time.now; }

  attach() {}
  detach() {}
  activate() { return { ok: false }; }
  update() {}
  onSolidContact() {}
}
