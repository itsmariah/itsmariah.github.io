import type { Localized } from '../i18n/I18nProvider';

export const profile = {
  name: 'Maria Mariah',
  email: 'mariamariahqfs@gmail.com',
  // Um currículo por idioma: o botão baixa o do idioma em que o site está
  cvUrl: {
    pt: '/assets/curriculo/Curriculo_Maria_Mariah.pdf',
    en: '/assets/curriculo/Resume_Maria_Mariah.pdf',
  } satisfies Localized,
  formspreeUrl: 'https://formspree.io/f/mojzobyk',
  links: {
    linkedin: 'https://www.linkedin.com/in/maria-mariah-queiroga-508757182/',
    github: 'https://github.com/itsmariah',
    whatsapp: 'https://wa.me/5583996148661',
  },
};
