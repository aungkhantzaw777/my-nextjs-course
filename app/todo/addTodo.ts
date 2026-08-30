"use server"

export default async function addTodo(data: FormData) {
    const name = data.get('name')

    // business logic
    console.log('name is: ->' , name)
}