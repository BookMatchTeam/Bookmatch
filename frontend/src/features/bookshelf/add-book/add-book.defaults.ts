import type { AddBookFormInput } from './add-book.schema'

export const addBookDefaultValues: AddBookFormInput = {
  title: '',
  author: '',
  condition: 'good',
  shareTypes: ['loan'],
  loanDays: 30,
}
