;(function () {
  try {
    var theme = localStorage.getItem('area.theme')
    var dark = theme === 'dark' || (theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    var language = localStorage.getItem('area.language')
    if (language === 'fr' || language === 'en') document.documentElement.lang = language
  } catch {
    document.documentElement.dataset.theme = 'light'
  }
})()
