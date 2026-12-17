import type { Root } from 'hast'
import { visit } from 'unist-util-visit'

export function promptImageText() {
  return (tree: Root) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'img' || index === undefined || !parent) return
      parent.children[index] = {
        type: 'text',
        value: typeof node.properties.alt === 'string' ? node.properties.alt : '',
      }
    })
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'a' || index === undefined || !parent) return
      let labeled = false
      visit(node, 'text', (text) => {
        if (/[^\p{White_Space}\p{Cc}\p{Cf}]/u.test(text.value)) labeled = true
      })
      if (labeled) return
      parent.children.splice(index, 1)
      return index
    })
  }
}
