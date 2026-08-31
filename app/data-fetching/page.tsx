import Link from "next/link"

export default async function DataFetchingPage() {
    const response = await fetch('https://jsonplaceholder.typicode.com/posts')
    const posts = await response.json()
    return (
        <div>
            <h1>Data Fetching Page</h1>
            <p>This is a page that demonstrates data fetching in Next.js.</p>
            <Link href={'/'}>back to home</Link>
            <ul>
                {
                    posts.map((post: any) => {
                        return (
                            <li key={post.id}>{post.title}{" "}<br></br>|{" "}{post.body}</li>
                        )
                    })
                }
            </ul>
        </div>
    )
}