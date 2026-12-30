(comment) @comment
(string) @string
(number) @number
(keyword) @keyword
(constant) @constant
(operator) @operator
(punctuation) @punctuation
(identifier) @variable
(function_declaration name: (identifier) @function)
((identifier) @function
 . (punctuation) @_open
 (#eq? @_open "("))
