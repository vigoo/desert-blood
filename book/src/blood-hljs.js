(function () {
  function registerBlood(hljs) {
    hljs.registerLanguage("blood", function (hljs) {
      var NUMBER_SUFFIX = "(?:u8|u16|u32|u64|i8|i16|i32|i64|f32|f64)";
      var INTERP_SUBST = {
        className: "subst",
        begin: /\$\{/,
        end: /\}/,
        keywords: "let mut move true false self Self"
      };
      var INTERP_VAR = {
        className: "subst",
        begin: /\$[A-Za-z_][A-Za-z0-9_]*/
      };
      var STRING = {
        className: "string",
        begin: /"/,
        end: /"/,
        contains: [
          hljs.BACKSLASH_ESCAPE,
          INTERP_SUBST,
          INTERP_VAR
        ]
      };
      var ATTRIBUTE = {
        className: "meta",
        begin: /@[A-Za-z_][A-Za-z0-9_.]*/,
        end: /(?=\s|$|\()/,
        relevance: 2
      };
      var VARIANT = {
        className: "symbol",
        begin: /\.[A-Z][A-Za-z0-9_]*/
      };
      var NUMBER = {
        className: "number",
        variants: [
          { begin: "\\b0x[0-9a-fA-F_]+" + NUMBER_SUFFIX + "?\\b" },
          { begin: "\\b0b[01_]+" + NUMBER_SUFFIX + "?\\b" },
          { begin: "\\b0o[0-7_]+" + NUMBER_SUFFIX + "?\\b" },
          { begin: "\\b[0-9][0-9_]*\\.[0-9][0-9_]*(?:[eE][+-]?[0-9_]+)?" + NUMBER_SUFFIX + "?\\b" },
          { begin: "\\b[0-9][0-9_]*" + NUMBER_SUFFIX + "?\\b" }
        ],
        relevance: 0
      };
      var FUNCTION_DEF = {
        beginKeywords: "fn",
        end: /[({<]/,
        excludeEnd: true,
        contains: [
          {
            className: "title function_",
            begin: /[A-Za-z_][A-Za-z0-9_.]*/
          }
        ]
      };
      var TYPE_DEF = {
        beginKeywords: "struct enum trait service layer",
        end: /[({<:]/,
        excludeEnd: true,
        contains: [
          {
            className: "title class_",
            begin: /[A-Za-z_][A-Za-z0-9_.]*/
          }
        ]
      };

      return {
        name: "Blood",
        aliases: ["blood"],
        keywords: {
          keyword:
            "namespace pub priv struct enum trait impl fn service layer const type test " +
            "let mut move view if else match for in while loop return break continue is as " +
            "needs fails provide try catch fail defer errdefer assert requires ensures from where",
          literal: "true false",
          type:
            "bool u8 u16 u32 u64 i8 i16 i32 i64 f32 f64 str Self " +
            "Vec Map Set Option Result Box Bytes Package Workspace Dep Batch Grant"
        },
        contains: [
          hljs.C_LINE_COMMENT_MODE,
          hljs.COMMENT("/\\*", "\\*/", { contains: ["self"] }),
          STRING,
          ATTRIBUTE,
          FUNCTION_DEF,
          TYPE_DEF,
          VARIANT,
          NUMBER
        ]
      };
    });
  }

  function highlightBloodBlocks() {
    if (typeof window.hljs === "undefined") {
      return;
    }
    registerBlood(window.hljs);
    var blocks = document.querySelectorAll("code.language-blood");
    for (var i = 0; i < blocks.length; i++) {
      var el = blocks[i];
      el.classList.remove("hljs");
      if (typeof window.hljs.highlightElement === "function") {
        window.hljs.highlightElement(el);
      } else if (typeof window.hljs.highlightBlock === "function") {
        window.hljs.highlightBlock(el);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", highlightBloodBlocks);
  } else {
    highlightBloodBlocks();
  }
})();
