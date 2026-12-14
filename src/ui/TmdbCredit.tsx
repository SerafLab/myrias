import tmdbLogo from '../assets/tmdb-logo.svg'

/** Always visible: Posters must never be shown without the TMDB credit. */
export function TmdbCredit() {
  return (
    <footer className="tmdb">
      <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">
        <img src={tmdbLogo} alt="TMDB" />
      </a>
      <span>Movie data and posters from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
    </footer>
  )
}
