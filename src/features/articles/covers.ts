import frequencyDepthImage from "../../assets/1mhz 3mhz.jpeg";
import tissueIntensityImage from "../../assets/ultrassom-efeitos-NAO-APAGAR.png";
import introductionPhoto from "../../assets/Ultrassom.jpg";
import practicePhoto from "../../assets/Ultrassom2.jpg";
import safetyPhoto from "../../assets/avaliacao-seguranca.webp";
import evidencePhoto from "../../assets/pesquisa-evidencias.png";

export type ArticleCoverImage = {
  src: string;
  alt: string;
  /** "contain" para diagramas (não cortar); "cover" para fotografias. */
  fit: "cover" | "contain";
};

/** Imagem de capa por artigo. Artigos sem imagem usam uma ilustração gerada. */
export const articleCovers: Record<string, ArticleCoverImage> = {
  introducao: {
    src: introductionPhoto,
    alt: "Fisioterapeuta aplicando ultrassom terapêutico nas costas de uma pessoa",
    fit: "cover",
  },
  parametros: {
    src: frequencyDepthImage,
    alt: "Ilustração comparando a penetração de transdutores de 1 MHz e 3 MHz nos tecidos",
    fit: "contain",
  },
  pulsado: {
    src: "/fisioterapia-com-ultrassom_38299.webp",
    alt: "Fisioterapeuta aplicando ultrassom terapêutico com gel no antebraço de uma pessoa",
    fit: "cover",
  },
  continuo: {
    src: "/ultrassom_terapeutico_ibramed_sonopulse_estetica-1024x576.jpg.bv_resized_desktop.jpg.bv.webp",
    alt: "Aplicação de ultrassom terapêutico com gel no tronco, com o aparelho ao fundo",
    fit: "cover",
  },
  efeitos: {
    src: tissueIntensityImage,
    alt: "Diagrama das intensidades relativas de 1 MHz e 3 MHz ao longo das camadas de tecido",
    fit: "contain",
  },
  seguranca: {
    src: safetyPhoto,
    alt: "Fisioterapeuta de máscara, viseira e luvas mobilizando a perna de uma pessoa deitada na maca",
    fit: "cover",
  },
  evidencias: {
    src: evidencePhoto,
    alt: "Profissional de saúde de jaleco e óculos consultando informações em um tablet",
    fit: "cover",
  },
  consideracoes: {
    src: practicePhoto,
    alt: "Aplicação de ultrassom terapêutico na região do joelho de uma pessoa",
    fit: "cover",
  },
};

/** Imagem de destaque da página inicial. */
export const heroImage = {
  src: practicePhoto,
  alt: "Fisioterapeuta aplicando ultrassom terapêutico no joelho de uma pessoa deitada",
};
