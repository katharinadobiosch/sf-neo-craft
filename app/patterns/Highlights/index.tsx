import type {LoaderFunctionArgs} from '@shopify/remix-oxygen';
import {json} from '@remix-run/server-runtime';
import {useLoaderData} from 'react-router';
import {ProjectGallery, type Project} from '../HeroSplit/ProjectGallery';

type MetaField = {
  key: string;
  type?: string;
  value?: string | null;
  reference?: unknown;
  references?: {nodes?: unknown[]} | null;
};

type ProjectNode = {
  id: string;
  fields: MetaField[];
};

type MediaImageRef = {
  __typename: 'MediaImage';
  image?: {
    url?: string;
    width?: number;
    height?: number;
    altText?: string | null;
  } | null;
};

type ProjectItem = Project & {position: number};

function isMediaImageRef(value: unknown): value is MediaImageRef {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as {__typename?: string}).__typename === 'MediaImage'
  );
}

export async function loader({context}: LoaderFunctionArgs) {
  const data = await context.storefront.query(PROJECTS_QUERY, {
    variables: {first: 50},
  });

  const nodes = (data?.metaobjects?.nodes ?? []) as ProjectNode[];

  const items: ProjectItem[] = nodes
    .map((node) => {
      const getField = (key: string) =>
        node.fields.find((field) => field.key === key);

      const title = getField('title')?.value?.trim() ?? '';
      const year = getField('year')?.value?.trim() ?? '';
      const client = getField('client')?.value?.trim() ?? '';
      const products = getField('products')?.value?.trim() ?? '';
      const descriptionField = getField('description');

      const rawPosition = getField('position')?.value;
      const position = rawPosition
        ? Number(rawPosition)
        : Number.MAX_SAFE_INTEGER;

      const imageField = getField('image');
      const imageReferences = imageField?.references?.nodes ?? [];

      const images = imageReferences
        .filter(isMediaImageRef)
        .filter(
          (
            reference,
          ): reference is MediaImageRef & {
            image: NonNullable<MediaImageRef['image']> & {url: string};
          } => Boolean(reference.image?.url),
        )
        .map((reference) => ({
          url: reference.image.url,
          width: reference.image.width,
          height: reference.image.height,
          altText: reference.image.altText ?? undefined,
        }));

      return {
        id: node.id,
        images,
        description: descriptionField?.value?.trim() ?? '',
        descriptionIsRichText: descriptionField?.type === 'rich_text_field',
        title,
        year,
        client,
        products,
        position,
      };
    })
    .sort((a, b) => a.position - b.position);

  return json<{items: ProjectItem[]; english: boolean}>({
    items,
    english: context.storefront.i18n.language === 'EN',
  });
}

const PROJECTS_QUERY = `#graphql
  query Projects($first: Int!) {
    metaobjects(type: "projects", first: $first) {
      nodes {
        id
        updatedAt
        fields {
          key
          type
          value
          references(first: 50) {
            nodes {
              __typename
              ... on MediaImage {
                image {
                  url
                  width
                  height
                  altText
                }
              }
            }
          }
        }
      }
    }
  }
`;

export default function ProjectsPage() {
  const {items, english} = useLoaderData<typeof loader>();
  return <ProjectGallery items={items} english={english} />;
}
