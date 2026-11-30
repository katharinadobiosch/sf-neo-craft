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
  client: string;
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

function isPortrait(image: ProjectImage) {
  return Boolean(image.width && image.height && image.height > image.width);
}

function ProjectImageView({
  image,
  title,
  sizes,
  className,
}: {
  image: ProjectImage;
  title: string;
  sizes: string;
  className?: string;
}) {
  return (
    <Image
      className={className}
      data={{...image, altText: image.altText || title}}
      sizes={sizes}
      loading="lazy"
    />
  );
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
      {items.map(({id, title, images, year, client, products, description}) => {
        const landscape = images.find((image) => !isPortrait(image));
        const portrait =
          images.find(isPortrait) ??
          images.find((image) => image !== landscape);
        const remaining = images.filter(
          (image) => image !== landscape && image !== portrait,
        );
        const hover =
          landscape && remaining.find((image) => !isPortrait(image));
        const extraImages = remaining.filter((image) => image !== hover);

        return (
          <div className="project-gallery__item" key={id}>
            <HeroSplit
              ariaLabel={title || (english ? 'Project' : 'Projekt')}
              className={[
                'project-gallery__entry',
                !portrait && 'project-gallery__entry--without-right',
                !landscape && 'project-gallery__entry--without-left',
              ]
                .filter(Boolean)
                .join(' ')}
              showDivider={Boolean(portrait)}
              leftTop={
                landscape && (
                  <div className="project-gallery__landscape">
                    <ProjectImageView
                      image={landscape}
                      title={title}
                      sizes="(min-width: 768px) 60vw, 100vw"
                    />
                    {hover && (
                      <ProjectImageView
                        className="project-gallery__hover"
                        image={hover}
                        title={title}
                        sizes="(min-width: 768px) 60vw, 100vw"
                      />
                    )}
                  </div>
                )
              }
              leftBottom={
                <div className="project-gallery__details">
                  {title && <h2>{title}</h2>}
                  {year && (
                    <p>
                      {english ? 'Year' : 'Jahr'}: {year}
                    </p>
                  )}
                  {client && (
                    <p>
                      {english ? 'Client' : 'Kunde'}: {client}
                    </p>
                  )}
                  {products && (
                    <p>
                      {english ? 'Products' : 'Produkte'}: {products}
                    </p>
                  )}
                  {description && (
                    <p className="project-gallery__description">
                      {description}
                    </p>
                  )}
                </div>
              }
              right={
                portrait && (
                  <ProjectImageView
                    image={portrait}
                    title={title}
                    sizes="(min-width: 768px) 35vw, 100vw"
                  />
                )
              }
            />
            {extraImages.length > 0 && (
              <div className="project-gallery__extra">
                {extraImages.map((image, index) => (
                  <ProjectImageView
                    key={`${image.url}-${index}`}
                    image={image}
                    title={title}
                    sizes="(min-width: 768px) 30vw, 50vw"
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
