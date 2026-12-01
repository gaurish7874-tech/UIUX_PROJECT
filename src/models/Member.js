export function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export class Member {
  constructor({ id = newId(), name, email = '', avatarColor = 'blue', createdAt = new Date().toISOString() }) {
    Object.assign(this, { id, name, email, avatarColor, createdAt })
  }

  getDisplayName() {
    return this.name
  }

  getInitials() {
    const parts = this.name.trim().split(/\s+/)
    return [parts[0], ...(parts.length > 1 ? [parts.at(-1)] : [])]
      .map((part) => Array.from(part)[0]).join('').toLocaleUpperCase()
  }
}
