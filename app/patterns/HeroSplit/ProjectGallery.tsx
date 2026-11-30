import {Image} from '@shopify/hydrogen';
import {HeroSplit} from './index';
import './projectGallery.scss';

type ProjectImage = {
  url: string;
  width?: number;
  height?: number;
  altText?: string;
};

export type Project = {
  id: string;
  images: ProjectImage[];
  title: string;
  year: string;
  products: string;
  description: string;
};

type RichTextNode = {
  type?: string;
  value?: string;
  children?: RichTextNode[];
};

function readText(node: RichTextNode): string {
  if (!node || typeof node !== 'object') return '';
  if (node.type === 'text') return node.value ?? '';
  const content = node.children?.map(readText) ?? [];
  return content.join(node.type === 'root' || node.type === 'list' ? '\n' : '');
}

export function projectDescription(value?: string | null) {
  if (!value) return '';
  try {
    const root = JSON.parse(value) as RichTextNode | null;
    if (root?.type === 'root') return readText(root).trim();
  } catch {
    // Plain-text metaobject fields already contain the display value.
  }
  return value.trim();
}

function ProjectImages({
  images,
  title,
}: {
  images: ProjectImage[];
  title: string;
}) {
  return images.map((image, index) => (
    <Image
      key={`${image.url}-${index}`}
      data={{...image, altText: image.altText || title}}
      sizes="(min-width: 768px) 44vw, 100vw"
      loading="lazy"
    />
  ));
}

export function ProjectGallery({
  items,
  english,
}: {
  items: Project[];
  english: boolean;
}) {
  return (
    <div className="project-gallery">
      {items.map(({id, title, images, year, products, description}) => {
        const details = (
          <div className="project-gallery__details">
            {title && <h2>{title}</h2>}
            {year && (
              <p>
                {english ? 'Year' : 'Jahr'}: {year}
              </p>
            )}
            {products && (
              <p>
                {english ? 'Products' : 'Produkte'}: {products}
              </p>
            )}
            {description && (
              <p className="project-gallery__description">{description}</p>
            )}
          </div>
        );
        return (
          <HeroSplit
            key={id}
            ariaLabel={title || (english ? 'Project' : 'Projekt')}
            className={`project-gallery__entry${images.length < 2 ? ' project-gallery__entry--single' : ''}`}
            showDivider={images.length > 1}
            leftTop={
              <ProjectImages
                images={images.filter((_, index) => index % 2 === 0)}
                title={title}
              />
            }
            leftBottom={details}
            right={
              <ProjectImages
                images={images.filter((_, index) => index % 2 === 1)}
                title={title}
              />
            }
          />
        );
      })}
    </div>
  );
}
