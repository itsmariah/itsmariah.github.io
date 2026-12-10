// Ligações da Learning Journey com o conteúdo que já existe em src/data.
// O banco guarda só o id; nome, ícone e link vêm sempre daqui (nada é copiado).
import { certificates } from '../data/certificates';
import { projects } from '../data/projects';
import { skillTiers } from '../data/skills';

export const projectById = new Map(projects.map((p) => [p.id, p]));
export const certificateById = new Map(certificates.map((c) => [c.id, c]));

/** Nomes de todas as skills, na ordem em que aparecem na seção Tecnologias */
export const skillNames: string[] = skillTiers.flatMap((tier) => tier.skills.map((s) => s.name));
const skillNameSet = new Set(skillNames);

export const isProjectId = (id: string) => projectById.has(id);
export const isCertificateId = (id: string) => certificateById.has(id);
export const isSkillName = (name: string) => skillNameSet.has(name);

/** Ids/nomes que ainda existem, na ordem original (referências removidas do site são ignoradas) */
export const knownProjects = (ids: readonly string[]) => ids.filter(isProjectId);
export const knownSkills = (names: readonly string[]) => names.filter(isSkillName);
