import { Icon, icons, type IconName } from '../icons/Icon'
import './posts.css'

export type Post = { href: string; title: string; line?: string; date: string; icon?: string }

/** The sign of a post, the pencil when it has none. */
export const sign = (name?: string) => (name && name in icons ? name : 'blog') as IconName

/** The list of posts: at the bottom of the home page, and after the last line of a post. */
export const Posts = ({ posts }: { posts: Post[] }) => (
  <ul className="posts">
    {posts.map(({ href, title, line, date, icon }) => (
      <li key={href}>
        <a href={href} data-icon={sign(icon)}>
          <span className="posts__sign" suppressHydrationWarning><Icon name={sign(icon)} /></span>
          <span className="posts__words">
            <span>{title}</span> {line && <span className="muted">{line}</span>} <span className="posts__date muted">{date}</span>
          </span>
          <svg className="posts__go" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 8h11M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </li>
    ))}
  </ul>
)
