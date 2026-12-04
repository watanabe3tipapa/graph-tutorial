import type { IndicatorsResponse, PopulationData, ReposResponse } from './types'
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