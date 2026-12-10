const remToPx = 16

function matches(query: string, width: number): boolean {
  const min = /min-width:\s*([\d.]+)(px|rem|em)/.exec(query)
  if (!min) return false
  const value = Number(min[1]) * (min[2] === 'px' ? 1 : remToPx)
  return width >= value
}

export function mediaQueryList(query: string, width: number | null): MediaQueryList {
  return {
    matches: width !== null && matches(query, width),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  } as MediaQueryList
}

export function setViewport(width: number | null): void {
  window.matchMedia = (query: string) => mediaQueryList(query, width)
}
