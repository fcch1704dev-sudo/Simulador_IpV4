/**
 * Una subred concreta: su red, su máscara y su posición dentro de la red original.
 * Todo lo demás (broadcast, primera, última) se deriva, así nunca queda un dato incoherente.
 */
export class Subnet {
  #index;
  #network;
  #mask;

  constructor({ index, network, mask }) {
    this.#index = index;
    this.#network = network;
    this.#mask = mask;
    Object.freeze(this);
  }

  /** Subred número `index` (desde 0): red original + index × tamaño del bloque. */
  static at(baseNetwork, mask, index) {
    return new Subnet({ index, network: baseNetwork.plus(index * mask.blockSize), mask });
  }

  get index() { return this.#index; }
  get ordinal() { return this.#index + 1; }   // el banco numera las subredes desde 1
  get network() { return this.#network; }
  get mask() { return this.#mask; }
  get broadcast() { return this.#network.or(this.#mask.wildcard()); }
  get firstHost() { return this.#network.plus(1); }
  get lastHost() { return this.broadcast.plus(-1); }
  get usableHosts() { return this.#mask.blockSize - 2; }

  contains(address) {
    return address.and(this.#mask).equals(this.#network);
  }

  toRow() {
    return {
      ordinal: this.ordinal,
      index: this.#index,
      network: this.#network.toString(),
      firstHost: this.firstHost.toString(),
      lastHost: this.lastHost.toString(),
      broadcast: this.broadcast.toString(),
      mask: this.#mask.toString(),
    };
  }
}
