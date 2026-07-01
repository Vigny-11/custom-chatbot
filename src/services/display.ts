import type { CompanionSystem } from '../types';

export function primaryCharacter(system: CompanionSystem) {
  return system.characters[0];
}

export function primaryCharacterName(system?: CompanionSystem): string {
  if (!system) return '还没有陪伴';
  return primaryCharacter(system)?.name?.trim() || '未创建角色';
}

export function primaryCharacterAvatar(system: CompanionSystem): string {
  return primaryCharacter(system)?.avatarUrl ?? '';
}

export function companionInitial(system: CompanionSystem): string {
  return primaryCharacterName(system).slice(0, 1);
}
