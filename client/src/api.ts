import type {
  IndicatorCatalogResponse,
  IndicatorsResponse,
  PopulationData,
  ReposResponse,
} from './types'
import populationFallback from './static/population.json'
import reposFallback from './static/ebpm-repos.json'
import indicatorsFallback from './static/dashboard-indicators.json'

export async function fetchPopulation(): Promise<PopulationData> {
  try {
    const res = await fetch('/api/population', { cache: 'no-store' })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    return res.json()
  } catch {
    return populationFallback
  }
}

export async function fetchRepos(): Promise<ReposResponse> {
  try {
    const res = await fetch('/api/repos', { cache: 'no-store' })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    return res.json()
  } catch {
    return { ...reposFallback, isLive: false }
  }
}

export async function fetchIndicators(): Promise<IndicatorsResponse> {
  try {
    const res = await fetch('/api/indicators', { cache: 'no-store' })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    return res.json()
  } catch {
    return { ...indicatorsFallback, isLive: false }
  }
}

let catalogPromise: Promise<IndicatorCatalogResponse> | null = null

export function fetchIndicatorCatalog(): Promise<IndicatorCatalogResponse> {
  if (!catalogPromise) {
    catalogPromise = fetch(`${import.meta.env.BASE_URL}data/indicator-catalog.json`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }
        return res.json()
      })
      .catch((error: unknown) => {
        catalogPromise = null
        throw error
      })
  }
  return catalogPromise
}