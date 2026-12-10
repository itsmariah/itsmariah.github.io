import { afterEach, describe, expect, it, vi } from 'vitest';
import { certificates } from '../data/certificates';
import { profile } from '../data/profile';
import { projects } from '../data/projects';
import { eventForLink, trackEvent } from './analytics';

describe('eventForLink', () => {
  it('reconhece o currículo de cada idioma', () => {
    expect(eventForLink(profile.cvUrl.pt)?.name).toBe('cv-download-pt');
    expect(eventForLink(profile.cvUrl.en)?.name).toBe('cv-download-en');
  });

  it('reconhece as redes sociais', () => {
    expect(eventForLink(profile.links.linkedin)?.name).toBe('social-linkedin');
    expect(eventForLink(profile.links.whatsapp)?.name).toBe('social-whatsapp');
  });

  it('reconhece o site e o código de cada projeto', () => {
    for (const p of projects) {
      expect(eventForLink(p.repoUrl)?.name).toBe(`projeto-codigo-${p.id}`);
      if (p.liveUrl) expect(eventForLink(p.liveUrl)?.name).toBe(`projeto-ao-vivo-${p.id}`);
    }
  });

  it('reconhece os certificados', () => {
    for (const c of certificates) expect(eventForLink(c.file)?.name).toBe(`certificado-${c.id}`);
  });

  it('ignora o resto', () => {
    expect(eventForLink('#projetos')).toBeNull();
    expect(eventForLink(null)).toBeNull();
  });

  it('os nomes dos eventos são únicos', () => {
    const urls = [
      ...Object.values(profile.cvUrl), ...Object.values(profile.links),
      ...projects.flatMap((p) => [p.repoUrl, p.liveUrl ?? '']).filter(Boolean),
      ...certificates.map((c) => c.file),
    ];
    const names = urls.map((url) => eventForLink(url)?.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('trackEvent', () => {
  afterEach(() => { delete window.goatcounter; });

  it('envia direto quando o script já carregou', () => {
    const count = vi.fn();
    window.goatcounter = { count };
    trackEvent('email-copiado', 'E-mail copiado');
    expect(count).toHaveBeenCalledWith({ path: 'email-copiado', title: 'E-mail copiado', event: true });
  });
});
