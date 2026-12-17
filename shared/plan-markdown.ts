import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import { EXIT, visit } from 'unist-util-visit'

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkRehype).freeze()

export function hasReviewablePlanMarkdown(markdown: string): boolean {
  const tree = parser.runSync(parser.parse(markdown))
  let visible = false
  visit(tree, 'text', (node) => {
    if (/[^\p{White_Space}\p{Cc}\p{Cf}]/u.test(node.value)) {
      visible = true
      return EXIT
    }
  })
  return visible
}
