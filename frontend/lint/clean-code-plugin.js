/**
 * Oxlint JS plugin enforcing AGENTS.md §6.2: no lambdas.
 * Arrow functions and anonymous function expressions are reported; use named functions.
 */

/** Tell whether a function expression is a class or object method. */
function isMethod(node) {
  const parent = node.parent
  return parent.type === 'MethodDefinition' || (parent.type === 'Property' && parent.method)
}

const noLambdas = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Disallow arrow functions and anonymous function expressions.' },
    messages: {
      lambda: 'Use a named function instead of a lambda (AGENTS.md §6.2).',
    },
  },
  /** Build the visitors that report each arrow function and anonymous function. */
  create(context) {
    /** Report every arrow function. */
    function reportArrowFunction(node) {
      context.report({ node, messageId: 'lambda' })
    }

    /** Report a function expression without a name, unless it is a method. */
    function reportAnonymousFunction(node) {
      if (node.id === null && !isMethod(node)) {
        context.report({ node, messageId: 'lambda' })
      }
    }

    return {
      ArrowFunctionExpression: reportArrowFunction,
      FunctionExpression: reportAnonymousFunction,
    }
  },
}

export default {
  meta: { name: 'clean-code' },
  rules: { 'no-lambdas': noLambdas },
}
