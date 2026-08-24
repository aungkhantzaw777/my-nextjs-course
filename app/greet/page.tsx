"use client"

import { useState } from "react"

export default function GreetPage() {
    const [text, setText] = useState('')
    const handleClick = () => {
        setText('hello world')
    }
    return (
        <div>
            <p>{text}</p>

            <button onClick={() => handleClick()}>click</button>
        </div>
    )
}