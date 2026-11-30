import {Image, RichText} from '@shopify/hydrogen';
import {HeroSplit_GalleryBand} from './index';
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
  descriptionIsRichText: boolean;
};

function isPortrait(image: ProjectImage) {
  return Boolean(image.width && image.height && image.height > image.width);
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
      {items.map(
        ({
          id,
          title,
          images,
          year,
          client,
          products,
          description,
          descriptionIsRichText,
        }) => {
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
              <HeroSplit_GalleryBand
                ariaLabel={title || (english ? 'Project' : 'Projekt')}
                className={[
                  'project-gallery__entry',
                  !portrait && 'project-gallery__entry--without-right',
                  !landscape && 'project-gallery__entry--without-left',
                ]
                  .filter(Boolean)
                  .join(' ')}
                leftImg={
                  landscape && {
                    ...landscape,
                    altText: landscape.altText || title,
                  }
                }
                leftHoverImg={
                  hover && {...hover, altText: hover.altText || title}
                }
                rightImg={
                  portrait && {...portrait, altText: portrait.altText || title}
                }
                details={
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
                      <div className="project-gallery__description">
                        {descriptionIsRichText ? (
                          <RichText data={description} />
                        ) : (
                          <p>{description}</p>
                        )}
                      </div>
                    )}
                  </div>
                }
              />
              {extraImages.length > 0 && (
                <div className="project-gallery__extra">
                  {extraImages.map((image, index) => (
                    <Image
                      key={`${image.url}-${index}`}
                      data={{...image, altText: image.altText || title}}
                      sizes="(min-width: 768px) 30vw, 50vw"
                      loading="lazy"
                    />
                  ))}
                </div>
              )}
            </div>
          );
        },
      )}
    </div>
  );
}
