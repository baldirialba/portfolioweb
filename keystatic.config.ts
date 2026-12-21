import { config, fields, collection } from '@keystatic/core';

const assetOptions = {
  directory: 'public/no-estava-previsto/uploads',
  publicPath: '/no-estava-previsto/uploads/',
};

const mediaFields = fields.conditional(
  fields.select({
    label: 'Tipo de contenido',
    options: [
      { label: 'Imagen JPG/PNG', value: 'image' },
      { label: 'Vídeo MP4', value: 'video' },
    ],
    defaultValue: 'image',
  }),
  {
    image: fields.object({
      image: fields.image({ label: 'Imagen JPG/PNG', ...assetOptions, validation: { isRequired: true } }),
      alt: fields.text({ label: 'Texto alternativo', defaultValue: 'Imagen del proyecto' }),
    }),
    video: fields.object({
      video: fields.file({
        label: 'Vídeo MP4',
        description: 'Sube el MP4. Se guarda directamente en el repositorio.',
        ...assetOptions,
        validation: { isRequired: true },
      }),
      poster: fields.image({
        label: 'Previsualización / portada del vídeo',
        description: 'Imagen que se muestra como referencia mientras editas el vídeo.',
        ...assetOptions,
      }),
      alt: fields.text({ label: 'Texto alternativo', defaultValue: 'Vídeo del proyecto' }),
    }),
  },
);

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
        description: fields.markdoc.inline({
          label: 'Descripción del proyecto',
          description: 'Un único bloque de escritura para todo el texto del caso.',
        }),
        credits: fields.text({
          label: 'Créditos (opcional)',
          description: 'Puedes dejar este campo vacío si el trabajo no necesita créditos.',
          multiline: true,
          defaultValue: '',
        }),
        gallery: fields.array(
          fields.object({
            media: mediaFields,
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
            label: 'Contenido visual del trabajo',
            description: 'Añade imágenes o vídeos. Cada elemento muestra su archivo y, en vídeos, una previsualización opcional.',
            itemLabel: (props) => props.fields?.media?.discriminant?.value === 'video' ? 'Vídeo MP4' : 'Imagen JPG/PNG',
          },
        ),
      },
    }),
  },
});
