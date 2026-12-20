import { config, fields, collection } from '@keystatic/core';

const assetOptions = {
  directory: 'public/no-estava-previsto/uploads',
  publicPath: '/no-estava-previsto/uploads/',
};

export default config({
  storage: {
    kind: 'github',
    repo: 'baldirialba/portfolioweb',
  },
  collections: {
    projects: collection({
      label: 'Trabajos',
      slugField: 'title',
      path: 'src/content/projects/*/',
      schema: {
        title: fields.slug({ name: { label: 'Título del trabajo' } }),
        cover: fields.image({
          label: 'Foto de portada',
          description: 'Imagen que aparece en el listado de trabajos.',
          ...assetOptions,
          validation: { isRequired: true },
        }),
        intro: fields.text({ label: 'Introducción', multiline: true }),
        description: fields.text({ label: 'Descripción', multiline: true }),
        closing: fields.text({ label: 'Cierre', multiline: true }),
        credits: fields.text({ label: 'Créditos', multiline: true }),
        gallery: fields.array(
          fields.object({
            kind: fields.select({
              label: 'Tipo de contenido',
              options: [
                { label: 'Imagen JPG/PNG', value: 'image' },
                { label: 'Vídeo MP4', value: 'video' },
              ],
              defaultValue: 'image',
            }),
            image: fields.image({ label: 'Imagen', ...assetOptions }),
            video: fields.file({
              label: 'Vídeo',
              description: 'MP4 recomendado, H.264, hasta 1080p.',
              ...assetOptions,
            }),
            alt: fields.text({ label: 'Texto alternativo', defaultValue: 'Imagen del proyecto' }),
            layout: fields.select({
              label: 'Disposición',
              options: [
                { label: 'Dos columnas', value: 'half' },
                { label: 'Ancho completo', value: 'full' },
              ],
              defaultValue: 'half',
            }),
          }),
          {
            label: 'Galería del trabajo',
            itemLabel: (props) => props.fields?.kind?.value === 'video' ? 'Vídeo' : 'Imagen',
          },
        ),
      },
    }),
  },
});

