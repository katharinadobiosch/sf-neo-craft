import {RichText} from '@shopify/hydrogen';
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
          const [landscape, landscapeHover] = images.filter(
            (image) => !isPortrait(image),
          );
          const [portrait, portraitHover] = images.filter(isPortrait);

          const withAlt = (image?: ProjectImage) =>
            image && {...image, altText: image.altText || title};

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
                leftImg={withAlt(landscape)}
                leftHoverImg={withAlt(landscapeHover)}
                rightImg={withAlt(portrait)}
                rightHoverImg={withAlt(portraitHover)}
                details={
                  <div className="project-gallery__details">
                    {title && !description && <h2>{title}</h2>}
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
            </div>
          );
        },
      )}
    </div>
  );
}
