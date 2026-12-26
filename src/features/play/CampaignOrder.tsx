import { useCatalogDimensions } from '../../api/catalog'
import { ApiError } from '../../api/http'
import defaultCardArt from '../../ui/cards/default-card-art.webp'
import { RemoteImage } from '../../ui/RemoteImage'

/** Ordem das dimensões lançadas, como o backend manda (REQ-315). */
export function CampaignOrder() {
  const dimensions = useCatalogDimensions()

  let status: string | null = null
  if (dimensions.isPending) status = 'Carregando a ordem da campanha…'
  else if (dimensions.isError)
    status =
      dimensions.error instanceof ApiError
        ? dimensions.error.message
        : 'Servidor indisponível. Tente novamente.'
  else if (dimensions.data.length === 0) status = 'Nenhuma dimensão lançada.'

  return (
    <section aria-labelledby="campaign-order-title">
      <h2 id="campaign-order-title">Ordem atual da campanha</h2>
      {status !== null ? (
        <p role="status">{status}</p>
      ) : (
        // Focável para a lista rolar pelo teclado quando não cabe na linha.
        <ol
          className="play__order"
          aria-labelledby="campaign-order-title"
          tabIndex={0}
        >
          {dimensions.data?.map((dimension) => (
            <li key={dimension.dimensionCardId}>
              <div className="play__dimension">
                <RemoteImage
                  src={dimension.thumbnailUrl ?? dimension.imageUrl}
                  className="play__art"
                  fallback={
                    <img
                      className="play__art"
                      src={defaultCardArt}
                      alt=""
                      aria-hidden="true"
                    />
                  }
                />
                <span className="play__collection">
                  {dimension.collectionName}
                </span>
                <strong>{dimension.name}</strong>
              </div>
              <span className="play__arrow" aria-hidden="true">
                →
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
