import tmdbLogo from '../assets/tmdb-logo.svg'

/** Always visible: Posters must never be shown without the TMDB credit. */
export function TmdbCredit() {
  return (
    <footer className="tmdb">
      <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">
        <img src={tmdbLogo} alt="TMDB" />
      </a>
      <span>Данные о фильмах и постеры — TMDB. Продукт использует TMDB API, но не одобрен и не сертифицирован TMDB.</span>
    </footer>
  )
}
