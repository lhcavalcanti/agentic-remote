import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import { EXIT, SKIP, visit } from 'unist-util-visit'

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkRehype).freeze()

export function hasReviewablePlanMarkdown(markdown: string): boolean {
  const tree = parser.runSync(parser.parse(markdown))
  let visible = false
  visit(tree, ['element', 'text'], (node, _index, parent) => {
    if (node.type === 'element') {
      if (Object.hasOwn(node.properties, 'dataFootnoteRef') ||
          Object.hasOwn(node.properties, 'dataFootnoteBackref') ||
          (node.properties.id === 'footnote-label' && parent?.type === 'element' && parent.properties.dataFootnotes)) {
        return SKIP
      }
    } else if (node.type === 'text' && /[^\p{White_Space}\p{Cc}\p{Cf}]/u.test(node.value)) {
      visible = true
      return EXIT
    }
  })
  return visible
}
