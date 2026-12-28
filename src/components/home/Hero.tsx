import Console, { type ConsoleProps } from './Console'
import styles from './Hero.module.css'

export default function Hero(props: ConsoleProps) {
  return <section className={styles.hero} aria-label="AW–01">
    <h1 className="sr-only">Aaron Walters — News, markets and podcasts</h1>
    <Console {...props} />
  </section>
}
