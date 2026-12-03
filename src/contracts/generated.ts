// Generated from public and candidate TypeScript types; run npm run schema:generate.
export const INTENT_REQUEST_SCHEMA = {
  "anyOf": [
    {
      "$ref": "#/definitions/D0"
    },
    {
      "$ref": "#/definitions/D15"
    }
  ],
  "definitions": {
    "D0": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "fields": {
          "anyOf": [
            {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            {
              "const": "all",
              "type": "string"
            }
          ]
        },
        "context": {
          "type": "object",
          "properties": {},
          "additionalProperties": true
        },
        "baseline": {
          "type": "object",
          "properties": {
            "schemaVersion": {
              "type": "string",
              "const": "3.0"
            },
            "coverage": {
              "enum": [
                "complete",
                "partial",
                "unavailable"
              ],
              "type": "string"
            },
            "scope": {
              "enum": [
                "current_request",
                "provided_materials"
              ],
              "type": "string"
            },
            "intents": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D5"
              }
            },
            "constraints": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "precondition",
                      "preference",
                      "prohibition",
                      "requirement"
                    ],
                    "type": "string"
                  },
                  "text": {
                    "type": "string"
                  },
                  "scope": {
                    "$ref": "#/definitions/D1"
                  },
                  "expression": {
                    "$ref": "#/definitions/D2"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "id",
                  "kind",
                  "scope",
                  "text"
                ]
              }
            },
            "unresolved": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "relations": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "fromId": {
                    "type": "string"
                  },
                  "toId": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "before",
                      "conditional",
                      "depends_on",
                      "exclusive",
                      "parallel"
                    ],
                    "type": "string"
                  },
                  "condition": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "fromId",
                  "id",
                  "kind",
                  "toId"
                ]
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "constraints",
            "coverage",
            "intents",
            "relations",
            "schemaVersion",
            "scope",
            "unresolved"
          ]
        },
        "referenceTime": {
          "type": "string"
        },
        "output": {
          "type": "object",
          "properties": {
            "suggestions": {
              "type": "boolean"
            },
            "evidence": {
              "type": "boolean"
            },
            "diagnostics": {
              "type": "boolean"
            },
            "extensions": {
              "type": "boolean"
            }
          },
          "additionalProperties": false
        },
        "input": {
          "pattern": "\\S",
          "type": "string"
        },
        "clarification": {
          "$ref": "#/definitions/D6"
        }
      },
      "required": [
        "input"
      ]
    },
    "D1": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "global"
            }
          },
          "additionalProperties": false,
          "required": [
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "intent",
                "phase"
              ],
              "type": "string"
            },
            "intentId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "target"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "referenceId",
            "type"
          ]
        }
      ]
    },
    "D2": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "comparison"
            },
            "left": {
              "$ref": "#/definitions/D3"
            },
            "operator": {
              "enum": [
                "eq",
                "gt",
                "gte",
                "lt",
                "lte",
                "neq"
              ],
              "type": "string"
            },
            "right": {
              "$ref": "#/definitions/D3"
            }
          },
          "additionalProperties": false,
          "required": [
            "left",
            "operator",
            "right",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "all",
                "any"
              ],
              "type": "string"
            },
            "items": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D2"
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "items",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "not"
            },
            "item": {
              "$ref": "#/definitions/D2"
            }
          },
          "additionalProperties": false,
          "required": [
            "item",
            "type"
          ]
        }
      ]
    },
    "D3": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "literal"
            },
            "value": {
              "$ref": "#/definitions/D4"
            }
          },
          "additionalProperties": false,
          "required": [
            "type",
            "value"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "input"
            },
            "intentId": {
              "type": "string"
            },
            "path": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "path",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "source"
            },
            "ref": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          },
          "additionalProperties": false,
          "required": [
            "ref",
            "type"
          ]
        }
      ]
    },
    "D4": {
      "anyOf": [
        {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D4"
          }
        },
        {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D4"
          }
        },
        {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                },
                {
                  "type": "number"
                },
                {
                  "type": "boolean"
                }
              ]
            }
          ]
        }
      ]
    },
    "D5": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "domain": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "action": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "target": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "goal": {
          "type": "string"
        },
        "understanding": {
          "enum": [
            "ambiguous",
            "clear",
            "conflicted",
            "incomplete"
          ],
          "type": "string"
        },
        "constraints": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "precondition",
                  "preference",
                  "prohibition",
                  "requirement"
                ],
                "type": "string"
              },
              "text": {
                "type": "string"
              },
              "scope": {
                "$ref": "#/definitions/D1"
              },
              "expression": {
                "$ref": "#/definitions/D2"
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "scope",
              "text"
            ]
          }
        },
        "inputs": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D4"
          }
        },
        "optional": {
          "type": "boolean"
        },
        "expectedOutput": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "references": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "entity",
                  "intent",
                  "source"
                ],
                "type": "string"
              },
              "ref": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "resolved": {
                "type": "boolean"
              },
              "description": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "ref",
              "resolved"
            ]
          }
        },
        "children": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D5"
          }
        },
        "extensions": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D4"
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "action",
        "children",
        "constraints",
        "domain",
        "extensions",
        "goal",
        "id",
        "inputs",
        "references",
        "target",
        "understanding"
      ]
    },
    "D6": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "scopeRef": {
          "minLength": 1,
          "type": "string"
        },
        "bindings": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D7"
          }
        },
        "responses": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D14"
          }
        }
      },
      "required": [
        "bindings",
        "responses",
        "scopeRef"
      ]
    },
    "D7": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "ref": {
          "minLength": 1,
          "type": "string"
        },
        "revision": {
          "type": "integer",
          "minimum": 1,
          "maximum": 9007199254740991
        },
        "target": {
          "$ref": "#/definitions/D8"
        },
        "issue": {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "code": {
              "type": "string"
            },
            "category": {
              "$ref": "#/definitions/D12"
            }
          },
          "required": [
            "category",
            "code"
          ]
        },
        "origin": {
          "enum": [
            "declared",
            "issued"
          ],
          "type": "string"
        },
        "state": {
          "enum": [
            "answered",
            "closed",
            "pending"
          ],
          "type": "string"
        },
        "answerForm": {
          "$ref": "#/definitions/D13"
        },
        "knownValueRef": {
          "type": "object",
          "properties": {
            "root": {
              "enum": [
                "baseline",
                "context",
                "extensionSchema",
                "input",
                "referenceTime",
                "schema",
                "semantics"
              ],
              "type": "string"
            },
            "pointer": {
              "type": "string"
            },
            "quote": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "pointer",
            "root"
          ]
        }
      },
      "required": [
        "answerForm",
        "issue",
        "origin",
        "ref",
        "revision",
        "state",
        "target"
      ]
    },
    "D8": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "field"
            },
            "location": {
              "$ref": "#/definitions/D9"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "location"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "reference"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "kind",
            "referenceId"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "facet"
            },
            "intentId": {
              "type": "string"
            },
            "facet": {
              "$ref": "#/definitions/D10"
            }
          },
          "additionalProperties": false,
          "required": [
            "facet",
            "intentId",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "constraint"
            },
            "constraintId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "constraintId",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "proposedValue"
            },
            "owner": {
              "$ref": "#/definitions/D11"
            },
            "label": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "label",
            "owner"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "supplied"
            },
            "label": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "label"
          ]
        }
      ]
    },
    "D9": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "container": {
          "enum": [
            "extensions",
            "facts",
            "inputs"
          ],
          "type": "string"
        },
        "intentId": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "field": {
          "type": "string"
        },
        "path": {
          "type": "string"
        }
      },
      "required": [
        "container",
        "field",
        "intentId",
        "path"
      ]
    },
    "D10": {
      "enum": [
        "action",
        "domain",
        "target"
      ],
      "type": "string"
    },
    "D11": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "enum": [
                "constraint",
                "intent"
              ],
              "type": "string"
            },
            "id": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "id",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "root"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind"
          ]
        }
      ]
    },
    "D12": {
      "enum": [
        "ambiguity",
        "conflict",
        "data",
        "missing"
      ],
      "type": "string"
    },
    "D13": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "open"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "choice"
            },
            "options": {
              "minItems": 1,
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "minLength": 1,
                    "type": "string"
                  },
                  "description": {
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "value": {
                    "$ref": "#/definitions/D4"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "description",
                  "id"
                ]
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "options"
          ]
        }
      ]
    },
    "D14": {
      "anyOf": [
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "value"
            },
            "value": {
              "$ref": "#/definitions/D4"
            }
          },
          "required": [
            "kind",
            "ref",
            "revision",
            "value"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "choice"
            },
            "optionId": {
              "type": "string"
            }
          },
          "required": [
            "kind",
            "optionId",
            "ref",
            "revision"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "decline"
            }
          },
          "required": [
            "kind",
            "ref",
            "revision"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "input"
            }
          },
          "required": [
            "kind",
            "ref",
            "revision"
          ]
        }
      ]
    },
    "D15": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "fields": {
          "anyOf": [
            {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            {
              "const": "all",
              "type": "string"
            }
          ]
        },
        "context": {
          "type": "object",
          "properties": {},
          "additionalProperties": true
        },
        "baseline": {
          "type": "object",
          "properties": {
            "schemaVersion": {
              "type": "string",
              "const": "3.0"
            },
            "coverage": {
              "enum": [
                "complete",
                "partial",
                "unavailable"
              ],
              "type": "string"
            },
            "scope": {
              "enum": [
                "current_request",
                "provided_materials"
              ],
              "type": "string"
            },
            "intents": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D5"
              }
            },
            "constraints": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "precondition",
                      "preference",
                      "prohibition",
                      "requirement"
                    ],
                    "type": "string"
                  },
                  "text": {
                    "type": "string"
                  },
                  "scope": {
                    "$ref": "#/definitions/D1"
                  },
                  "expression": {
                    "$ref": "#/definitions/D2"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "id",
                  "kind",
                  "scope",
                  "text"
                ]
              }
            },
            "unresolved": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "relations": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "fromId": {
                    "type": "string"
                  },
                  "toId": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "before",
                      "conditional",
                      "depends_on",
                      "exclusive",
                      "parallel"
                    ],
                    "type": "string"
                  },
                  "condition": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "fromId",
                  "id",
                  "kind",
                  "toId"
                ]
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "constraints",
            "coverage",
            "intents",
            "relations",
            "schemaVersion",
            "scope",
            "unresolved"
          ]
        },
        "referenceTime": {
          "type": "string"
        },
        "output": {
          "type": "object",
          "properties": {
            "suggestions": {
              "type": "boolean"
            },
            "evidence": {
              "type": "boolean"
            },
            "diagnostics": {
              "type": "boolean"
            },
            "extensions": {
              "type": "boolean"
            }
          },
          "additionalProperties": false
        },
        "clarification": {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "scopeRef": {
              "minLength": 1,
              "type": "string"
            },
            "bindings": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D7"
              }
            },
            "responses": {
              "type": "array",
              "items": [
                {
                  "$ref": "#/definitions/D16"
                }
              ],
              "minItems": 1,
              "additionalItems": {
                "$ref": "#/definitions/D16"
              }
            }
          },
          "required": [
            "bindings",
            "responses",
            "scopeRef"
          ]
        }
      },
      "required": [
        "clarification"
      ]
    },
    "D16": {
      "anyOf": [
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "value"
            },
            "value": {
              "$ref": "#/definitions/D4"
            }
          },
          "required": [
            "kind",
            "ref",
            "revision",
            "value"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "choice"
            },
            "optionId": {
              "type": "string"
            }
          },
          "required": [
            "kind",
            "optionId",
            "ref",
            "revision"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "decline"
            }
          },
          "required": [
            "kind",
            "ref",
            "revision"
          ]
        }
      ]
    }
  },
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object"
} as const;
export const MCP_PARSE_SCHEMA = {
  "anyOf": [
    {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "fields": {
          "anyOf": [
            {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            {
              "const": "all",
              "type": "string"
            }
          ]
        },
        "context": {
          "type": "object",
          "properties": {},
          "additionalProperties": true
        },
        "baseline": {
          "type": "object",
          "properties": {
            "schemaVersion": {
              "type": "string",
              "const": "3.0"
            },
            "coverage": {
              "enum": [
                "complete",
                "partial",
                "unavailable"
              ],
              "type": "string"
            },
            "scope": {
              "enum": [
                "current_request",
                "provided_materials"
              ],
              "type": "string"
            },
            "intents": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D4"
              }
            },
            "constraints": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "precondition",
                      "preference",
                      "prohibition",
                      "requirement"
                    ],
                    "type": "string"
                  },
                  "text": {
                    "type": "string"
                  },
                  "scope": {
                    "$ref": "#/definitions/D0"
                  },
                  "expression": {
                    "$ref": "#/definitions/D1"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "id",
                  "kind",
                  "scope",
                  "text"
                ]
              }
            },
            "unresolved": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "relations": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "fromId": {
                    "type": "string"
                  },
                  "toId": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "before",
                      "conditional",
                      "depends_on",
                      "exclusive",
                      "parallel"
                    ],
                    "type": "string"
                  },
                  "condition": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "fromId",
                  "id",
                  "kind",
                  "toId"
                ]
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "constraints",
            "coverage",
            "intents",
            "relations",
            "schemaVersion",
            "scope",
            "unresolved"
          ]
        },
        "referenceTime": {
          "type": "string"
        },
        "output": {
          "type": "object",
          "properties": {
            "suggestions": {
              "type": "boolean"
            },
            "evidence": {
              "type": "boolean"
            },
            "diagnostics": {
              "type": "boolean"
            },
            "extensions": {
              "type": "boolean"
            }
          },
          "additionalProperties": false
        },
        "input": {
          "pattern": "\\S",
          "type": "string"
        },
        "clarification": {
          "$ref": "#/definitions/D5"
        },
        "instance": {
          "type": "string"
        }
      },
      "required": [
        "input"
      ]
    },
    {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "fields": {
          "anyOf": [
            {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            {
              "const": "all",
              "type": "string"
            }
          ]
        },
        "context": {
          "type": "object",
          "properties": {},
          "additionalProperties": true
        },
        "baseline": {
          "type": "object",
          "properties": {
            "schemaVersion": {
              "type": "string",
              "const": "3.0"
            },
            "coverage": {
              "enum": [
                "complete",
                "partial",
                "unavailable"
              ],
              "type": "string"
            },
            "scope": {
              "enum": [
                "current_request",
                "provided_materials"
              ],
              "type": "string"
            },
            "intents": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D4"
              }
            },
            "constraints": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "precondition",
                      "preference",
                      "prohibition",
                      "requirement"
                    ],
                    "type": "string"
                  },
                  "text": {
                    "type": "string"
                  },
                  "scope": {
                    "$ref": "#/definitions/D0"
                  },
                  "expression": {
                    "$ref": "#/definitions/D1"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "id",
                  "kind",
                  "scope",
                  "text"
                ]
              }
            },
            "unresolved": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "relations": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "fromId": {
                    "type": "string"
                  },
                  "toId": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "before",
                      "conditional",
                      "depends_on",
                      "exclusive",
                      "parallel"
                    ],
                    "type": "string"
                  },
                  "condition": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "fromId",
                  "id",
                  "kind",
                  "toId"
                ]
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "constraints",
            "coverage",
            "intents",
            "relations",
            "schemaVersion",
            "scope",
            "unresolved"
          ]
        },
        "referenceTime": {
          "type": "string"
        },
        "output": {
          "type": "object",
          "properties": {
            "suggestions": {
              "type": "boolean"
            },
            "evidence": {
              "type": "boolean"
            },
            "diagnostics": {
              "type": "boolean"
            },
            "extensions": {
              "type": "boolean"
            }
          },
          "additionalProperties": false
        },
        "clarification": {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "scopeRef": {
              "minLength": 1,
              "type": "string"
            },
            "bindings": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D6"
              }
            },
            "responses": {
              "type": "array",
              "items": [
                {
                  "$ref": "#/definitions/D14"
                }
              ],
              "minItems": 1,
              "additionalItems": {
                "$ref": "#/definitions/D14"
              }
            }
          },
          "required": [
            "bindings",
            "responses",
            "scopeRef"
          ]
        },
        "instance": {
          "type": "string"
        }
      },
      "required": [
        "clarification"
      ]
    }
  ],
  "definitions": {
    "D0": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "global"
            }
          },
          "additionalProperties": false,
          "required": [
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "intent",
                "phase"
              ],
              "type": "string"
            },
            "intentId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "target"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "referenceId",
            "type"
          ]
        }
      ]
    },
    "D1": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "comparison"
            },
            "left": {
              "$ref": "#/definitions/D2"
            },
            "operator": {
              "enum": [
                "eq",
                "gt",
                "gte",
                "lt",
                "lte",
                "neq"
              ],
              "type": "string"
            },
            "right": {
              "$ref": "#/definitions/D2"
            }
          },
          "additionalProperties": false,
          "required": [
            "left",
            "operator",
            "right",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "all",
                "any"
              ],
              "type": "string"
            },
            "items": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D1"
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "items",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "not"
            },
            "item": {
              "$ref": "#/definitions/D1"
            }
          },
          "additionalProperties": false,
          "required": [
            "item",
            "type"
          ]
        }
      ]
    },
    "D2": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "literal"
            },
            "value": {
              "$ref": "#/definitions/D3"
            }
          },
          "additionalProperties": false,
          "required": [
            "type",
            "value"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "input"
            },
            "intentId": {
              "type": "string"
            },
            "path": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "path",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "source"
            },
            "ref": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          },
          "additionalProperties": false,
          "required": [
            "ref",
            "type"
          ]
        }
      ]
    },
    "D3": {
      "anyOf": [
        {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D3"
          }
        },
        {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D3"
          }
        },
        {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                },
                {
                  "type": "number"
                },
                {
                  "type": "boolean"
                }
              ]
            }
          ]
        }
      ]
    },
    "D4": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "domain": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "action": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "target": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "goal": {
          "type": "string"
        },
        "understanding": {
          "enum": [
            "ambiguous",
            "clear",
            "conflicted",
            "incomplete"
          ],
          "type": "string"
        },
        "constraints": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "precondition",
                  "preference",
                  "prohibition",
                  "requirement"
                ],
                "type": "string"
              },
              "text": {
                "type": "string"
              },
              "scope": {
                "$ref": "#/definitions/D0"
              },
              "expression": {
                "$ref": "#/definitions/D1"
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "scope",
              "text"
            ]
          }
        },
        "inputs": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D3"
          }
        },
        "optional": {
          "type": "boolean"
        },
        "expectedOutput": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "references": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "entity",
                  "intent",
                  "source"
                ],
                "type": "string"
              },
              "ref": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "resolved": {
                "type": "boolean"
              },
              "description": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "ref",
              "resolved"
            ]
          }
        },
        "children": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D4"
          }
        },
        "extensions": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D3"
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "action",
        "children",
        "constraints",
        "domain",
        "extensions",
        "goal",
        "id",
        "inputs",
        "references",
        "target",
        "understanding"
      ]
    },
    "D5": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "scopeRef": {
          "minLength": 1,
          "type": "string"
        },
        "bindings": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D6"
          }
        },
        "responses": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D13"
          }
        }
      },
      "required": [
        "bindings",
        "responses",
        "scopeRef"
      ]
    },
    "D6": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "ref": {
          "minLength": 1,
          "type": "string"
        },
        "revision": {
          "type": "integer",
          "minimum": 1,
          "maximum": 9007199254740991
        },
        "target": {
          "$ref": "#/definitions/D7"
        },
        "issue": {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "code": {
              "type": "string"
            },
            "category": {
              "$ref": "#/definitions/D11"
            }
          },
          "required": [
            "category",
            "code"
          ]
        },
        "origin": {
          "enum": [
            "declared",
            "issued"
          ],
          "type": "string"
        },
        "state": {
          "enum": [
            "answered",
            "closed",
            "pending"
          ],
          "type": "string"
        },
        "answerForm": {
          "$ref": "#/definitions/D12"
        },
        "knownValueRef": {
          "type": "object",
          "properties": {
            "root": {
              "enum": [
                "baseline",
                "context",
                "extensionSchema",
                "input",
                "referenceTime",
                "schema",
                "semantics"
              ],
              "type": "string"
            },
            "pointer": {
              "type": "string"
            },
            "quote": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "pointer",
            "root"
          ]
        }
      },
      "required": [
        "answerForm",
        "issue",
        "origin",
        "ref",
        "revision",
        "state",
        "target"
      ]
    },
    "D7": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "field"
            },
            "location": {
              "$ref": "#/definitions/D8"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "location"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "reference"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "kind",
            "referenceId"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "facet"
            },
            "intentId": {
              "type": "string"
            },
            "facet": {
              "$ref": "#/definitions/D9"
            }
          },
          "additionalProperties": false,
          "required": [
            "facet",
            "intentId",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "constraint"
            },
            "constraintId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "constraintId",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "proposedValue"
            },
            "owner": {
              "$ref": "#/definitions/D10"
            },
            "label": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "label",
            "owner"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "supplied"
            },
            "label": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "label"
          ]
        }
      ]
    },
    "D8": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "container": {
          "enum": [
            "extensions",
            "facts",
            "inputs"
          ],
          "type": "string"
        },
        "intentId": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "field": {
          "type": "string"
        },
        "path": {
          "type": "string"
        }
      },
      "required": [
        "container",
        "field",
        "intentId",
        "path"
      ]
    },
    "D9": {
      "enum": [
        "action",
        "domain",
        "target"
      ],
      "type": "string"
    },
    "D10": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "enum": [
                "constraint",
                "intent"
              ],
              "type": "string"
            },
            "id": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "id",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "root"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind"
          ]
        }
      ]
    },
    "D11": {
      "enum": [
        "ambiguity",
        "conflict",
        "data",
        "missing"
      ],
      "type": "string"
    },
    "D12": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "open"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "choice"
            },
            "options": {
              "minItems": 1,
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "minLength": 1,
                    "type": "string"
                  },
                  "description": {
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "value": {
                    "$ref": "#/definitions/D3"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "description",
                  "id"
                ]
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "options"
          ]
        }
      ]
    },
    "D13": {
      "anyOf": [
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "value"
            },
            "value": {
              "$ref": "#/definitions/D3"
            }
          },
          "required": [
            "kind",
            "ref",
            "revision",
            "value"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "choice"
            },
            "optionId": {
              "type": "string"
            }
          },
          "required": [
            "kind",
            "optionId",
            "ref",
            "revision"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "decline"
            }
          },
          "required": [
            "kind",
            "ref",
            "revision"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "input"
            }
          },
          "required": [
            "kind",
            "ref",
            "revision"
          ]
        }
      ]
    },
    "D14": {
      "anyOf": [
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "value"
            },
            "value": {
              "$ref": "#/definitions/D3"
            }
          },
          "required": [
            "kind",
            "ref",
            "revision",
            "value"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "choice"
            },
            "optionId": {
              "type": "string"
            }
          },
          "required": [
            "kind",
            "optionId",
            "ref",
            "revision"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "ref": {
              "minLength": 1,
              "type": "string"
            },
            "revision": {
              "type": "integer",
              "minimum": 1,
              "maximum": 9007199254740991
            },
            "kind": {
              "type": "string",
              "const": "decline"
            }
          },
          "required": [
            "kind",
            "ref",
            "revision"
          ]
        }
      ]
    }
  },
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object"
} as const;
export const HOST_PREPARE_SCHEMA = {
  "anyOf": [
    {
      "type": "object",
      "properties": {
        "kind": {
          "type": "string",
          "const": "model_task"
        },
        "requestId": {
          "type": "string"
        },
        "submissionToken": {
          "type": "string"
        },
        "instructions": {
          "type": "string"
        },
        "input": {
          "$ref": "#/definitions/D1"
        },
        "outputSchema": {
          "$ref": "#/definitions/D1"
        }
      },
      "additionalProperties": false,
      "required": [
        "input",
        "instructions",
        "kind",
        "outputSchema",
        "requestId",
        "submissionToken"
      ]
    },
    {
      "type": "object",
      "properties": {
        "kind": {
          "type": "string",
          "const": "local_result"
        },
        "result": {
          "$ref": "#/definitions/D2"
        }
      },
      "additionalProperties": false,
      "required": [
        "kind",
        "result"
      ]
    }
  ],
  "definitions": {
    "D0": {
      "anyOf": [
        {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D0"
          }
        },
        {
          "$ref": "#/definitions/D1"
        },
        {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                },
                {
                  "type": "number"
                },
                {
                  "type": "boolean"
                }
              ]
            }
          ]
        }
      ]
    },
    "D1": {
      "type": "object",
      "additionalProperties": {
        "$ref": "#/definitions/D0"
      }
    },
    "D2": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "schemaVersion": {
          "type": "string",
          "const": "3.0"
        },
        "status": {
          "enum": [
            "complete",
            "partial"
          ],
          "type": "string"
        },
        "effective": {
          "type": "object",
          "properties": {
            "schemaVersion": {
              "type": "string",
              "const": "3.0"
            },
            "coverage": {
              "enum": [
                "complete",
                "partial",
                "unavailable"
              ],
              "type": "string"
            },
            "scope": {
              "enum": [
                "current_request",
                "provided_materials"
              ],
              "type": "string"
            },
            "intents": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D6"
              }
            },
            "constraints": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "precondition",
                      "preference",
                      "prohibition",
                      "requirement"
                    ],
                    "type": "string"
                  },
                  "text": {
                    "type": "string"
                  },
                  "scope": {
                    "$ref": "#/definitions/D3"
                  },
                  "expression": {
                    "$ref": "#/definitions/D4"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "id",
                  "kind",
                  "scope",
                  "text"
                ]
              }
            },
            "unresolved": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "relations": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "fromId": {
                    "type": "string"
                  },
                  "toId": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "before",
                      "conditional",
                      "depends_on",
                      "exclusive",
                      "parallel"
                    ],
                    "type": "string"
                  },
                  "condition": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "fromId",
                  "id",
                  "kind",
                  "toId"
                ]
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "constraints",
            "coverage",
            "intents",
            "relations",
            "schemaVersion",
            "scope",
            "unresolved"
          ]
        },
        "fieldResults": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "container": {
                "enum": [
                  "extensions",
                  "facts",
                  "inputs"
                ],
                "type": "string"
              },
              "intentId": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "field": {
                "type": "string"
              },
              "path": {
                "type": "string"
              },
              "trigger": {
                "enum": [
                  "invalidation",
                  "selection"
                ],
                "type": "string"
              },
              "status": {
                "enum": [
                  "explicit_null",
                  "invalid",
                  "invalidated",
                  "not_applicable",
                  "not_provided",
                  "present",
                  "removed",
                  "unknown"
                ],
                "type": "string"
              },
              "explanation": {
                "type": "string"
              },
              "rawText": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "container",
              "field",
              "intentId",
              "path",
              "status",
              "trigger"
            ]
          }
        },
        "issues": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "container": {
                "enum": [
                  "extensions",
                  "facts",
                  "inputs"
                ],
                "type": "string"
              },
              "id": {
                "type": "string"
              },
              "code": {
                "type": "string"
              },
              "category": {
                "enum": [
                  "ambiguity",
                  "conflict",
                  "context",
                  "data",
                  "missing"
                ],
                "type": "string"
              },
              "message": {
                "type": "string"
              },
              "intentId": {
                "type": "string"
              },
              "field": {
                "type": "string"
              },
              "path": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              },
              "candidates": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "id": {
                      "type": "string"
                    },
                    "description": {
                      "type": "string"
                    },
                    "intentId": {
                      "type": "string"
                    },
                    "sourceRefs": {
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "root": {
                            "enum": [
                              "baseline",
                              "context",
                              "extensionSchema",
                              "input",
                              "referenceTime",
                              "schema",
                              "semantics"
                            ],
                            "type": "string"
                          },
                          "pointer": {
                            "type": "string"
                          },
                          "quote": {
                            "type": "string"
                          }
                        },
                        "additionalProperties": false,
                        "required": [
                          "pointer",
                          "root"
                        ]
                      }
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "description",
                    "id",
                    "sourceRefs"
                  ]
                }
              },
              "questions": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "question": {
                      "type": "string"
                    },
                    "optionIds": {
                      "type": "array",
                      "items": {
                        "type": "string"
                      }
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "question"
                  ]
                }
              },
              "clarification": {
                "$ref": "#/definitions/D7"
              }
            },
            "additionalProperties": false,
            "required": [
              "category",
              "code",
              "id",
              "message"
            ]
          }
        },
        "inferences": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "target": {
                "type": "string"
              },
              "candidate": {
                "$ref": "#/definitions/D0"
              },
              "explanation": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "explanation",
              "sourceRefs",
              "target"
            ]
          }
        },
        "suggestions": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "kind": {
                "enum": [
                  "clarification",
                  "conflict_warning",
                  "semantic_improvement"
                ],
                "type": "string"
              },
              "text": {
                "type": "string"
              },
              "relatesTo": {
                "type": "array",
                "items": {
                  "type": "string"
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "kind",
              "text"
            ]
          }
        },
        "evidence": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "target": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "sourceRefs",
              "target"
            ]
          }
        },
        "diagnostics": {
          "type": "object",
          "properties": {
            "durationMs": {
              "type": "number"
            },
            "modelCallCount": {
              "type": "number"
            }
          },
          "additionalProperties": false
        },
        "turn": {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "facts": {
              "$ref": "#/definitions/D1"
            },
            "clarificationResults": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "answerRef": {
                    "$ref": "#/definitions/D14"
                  },
                  "status": {
                    "enum": [
                      "declined",
                      "resolved",
                      "unresolved"
                    ],
                    "type": "string"
                  },
                  "selectedOptionId": {
                    "type": "string"
                  },
                  "fieldEffect": {
                    "type": "object",
                    "properties": {
                      "fieldResultPointer": {
                        "type": "string"
                      },
                      "valuePointer": {
                        "type": "string"
                      }
                    },
                    "additionalProperties": false,
                    "required": [
                      "fieldResultPointer",
                      "valuePointer"
                    ]
                  }
                },
                "additionalProperties": false,
                "required": [
                  "answerRef",
                  "status"
                ]
              }
            },
            "intentIds": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "kind": {
              "type": "string",
              "const": "answer"
            },
            "changes": {
              "type": "array",
              "minItems": 0,
              "maxItems": 0
            }
          },
          "required": [
            "changes",
            "clarificationResults",
            "facts",
            "intentIds",
            "kind"
          ]
        }
      },
      "required": [
        "effective",
        "fieldResults",
        "inferences",
        "issues",
        "schemaVersion",
        "status",
        "turn"
      ]
    },
    "D3": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "global"
            }
          },
          "additionalProperties": false,
          "required": [
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "intent",
                "phase"
              ],
              "type": "string"
            },
            "intentId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "target"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "referenceId",
            "type"
          ]
        }
      ]
    },
    "D4": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "comparison"
            },
            "left": {
              "$ref": "#/definitions/D5"
            },
            "operator": {
              "enum": [
                "eq",
                "gt",
                "gte",
                "lt",
                "lte",
                "neq"
              ],
              "type": "string"
            },
            "right": {
              "$ref": "#/definitions/D5"
            }
          },
          "additionalProperties": false,
          "required": [
            "left",
            "operator",
            "right",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "all",
                "any"
              ],
              "type": "string"
            },
            "items": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D4"
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "items",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "not"
            },
            "item": {
              "$ref": "#/definitions/D4"
            }
          },
          "additionalProperties": false,
          "required": [
            "item",
            "type"
          ]
        }
      ]
    },
    "D5": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "literal"
            },
            "value": {
              "$ref": "#/definitions/D0"
            }
          },
          "additionalProperties": false,
          "required": [
            "type",
            "value"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "input"
            },
            "intentId": {
              "type": "string"
            },
            "path": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "path",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "source"
            },
            "ref": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          },
          "additionalProperties": false,
          "required": [
            "ref",
            "type"
          ]
        }
      ]
    },
    "D6": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "domain": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "action": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "target": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "goal": {
          "type": "string"
        },
        "understanding": {
          "enum": [
            "ambiguous",
            "clear",
            "conflicted",
            "incomplete"
          ],
          "type": "string"
        },
        "constraints": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "precondition",
                  "preference",
                  "prohibition",
                  "requirement"
                ],
                "type": "string"
              },
              "text": {
                "type": "string"
              },
              "scope": {
                "$ref": "#/definitions/D3"
              },
              "expression": {
                "$ref": "#/definitions/D4"
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "scope",
              "text"
            ]
          }
        },
        "inputs": {
          "$ref": "#/definitions/D1"
        },
        "optional": {
          "type": "boolean"
        },
        "expectedOutput": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "references": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "entity",
                  "intent",
                  "source"
                ],
                "type": "string"
              },
              "ref": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "resolved": {
                "type": "boolean"
              },
              "description": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "ref",
              "resolved"
            ]
          }
        },
        "children": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D6"
          }
        },
        "extensions": {
          "$ref": "#/definitions/D1"
        }
      },
      "additionalProperties": false,
      "required": [
        "action",
        "children",
        "constraints",
        "domain",
        "extensions",
        "goal",
        "id",
        "inputs",
        "references",
        "target",
        "understanding"
      ]
    },
    "D7": {
      "anyOf": [
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "basis": {
              "$ref": "#/definitions/D8"
            },
            "questionIndex": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "target": {
              "$ref": "#/definitions/D9"
            },
            "binding": {
              "$ref": "#/definitions/D13"
            }
          },
          "required": [
            "basis",
            "questionIndex",
            "target"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "basis": {
              "$ref": "#/definitions/D8"
            },
            "questionIndex": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "target": {
              "type": "object",
              "properties": {
                "kind": {
                  "type": "string",
                  "const": "supplied"
                },
                "label": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "kind",
                "label"
              ]
            },
            "binding": {
              "$ref": "#/definitions/D13"
            }
          },
          "required": [
            "basis",
            "binding",
            "questionIndex",
            "target"
          ]
        }
      ]
    },
    "D8": {
      "enum": [
        "declared",
        "formal",
        "proposed"
      ],
      "type": "string"
    },
    "D9": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "field"
            },
            "location": {
              "$ref": "#/definitions/D10"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "location"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "reference"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "kind",
            "referenceId"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "facet"
            },
            "intentId": {
              "type": "string"
            },
            "facet": {
              "$ref": "#/definitions/D11"
            }
          },
          "additionalProperties": false,
          "required": [
            "facet",
            "intentId",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "constraint"
            },
            "constraintId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "constraintId",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "proposedValue"
            },
            "owner": {
              "$ref": "#/definitions/D12"
            },
            "label": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "label",
            "owner"
          ]
        }
      ]
    },
    "D10": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "container": {
          "enum": [
            "extensions",
            "facts",
            "inputs"
          ],
          "type": "string"
        },
        "intentId": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "field": {
          "type": "string"
        },
        "path": {
          "type": "string"
        }
      },
      "required": [
        "container",
        "field",
        "intentId",
        "path"
      ]
    },
    "D11": {
      "enum": [
        "action",
        "domain",
        "target"
      ],
      "type": "string"
    },
    "D12": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "enum": [
                "constraint",
                "intent"
              ],
              "type": "string"
            },
            "id": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "id",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "root"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind"
          ]
        }
      ]
    },
    "D13": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "scopeRef": {
          "minLength": 1,
          "type": "string"
        },
        "ref": {
          "minLength": 1,
          "type": "string"
        },
        "revision": {
          "type": "integer",
          "minimum": 1,
          "maximum": 9007199254740991
        }
      },
      "required": [
        "ref",
        "revision",
        "scopeRef"
      ]
    },
    "D14": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "kind": {
          "type": "string",
          "const": "answer"
        },
        "scopeRef": {
          "minLength": 1,
          "type": "string"
        },
        "ref": {
          "minLength": 1,
          "type": "string"
        },
        "revision": {
          "type": "integer",
          "minimum": 1,
          "maximum": 9007199254740991
        }
      },
      "required": [
        "kind",
        "ref",
        "revision",
        "scopeRef"
      ]
    }
  },
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object"
} as const;
export const TEXT_RESULT_SCHEMA = {
  "additionalProperties": false,
  "type": "object",
  "properties": {
    "schemaVersion": {
      "type": "string",
      "const": "3.0"
    },
    "status": {
      "enum": [
        "complete",
        "partial"
      ],
      "type": "string"
    },
    "effective": {
      "type": "object",
      "properties": {
        "schemaVersion": {
          "type": "string",
          "const": "3.0"
        },
        "coverage": {
          "enum": [
            "complete",
            "partial",
            "unavailable"
          ],
          "type": "string"
        },
        "scope": {
          "enum": [
            "current_request",
            "provided_materials"
          ],
          "type": "string"
        },
        "intents": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D4"
          }
        },
        "constraints": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "precondition",
                  "preference",
                  "prohibition",
                  "requirement"
                ],
                "type": "string"
              },
              "text": {
                "type": "string"
              },
              "scope": {
                "$ref": "#/definitions/D0"
              },
              "expression": {
                "$ref": "#/definitions/D1"
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "scope",
              "text"
            ]
          }
        },
        "unresolved": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "relations": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "fromId": {
                "type": "string"
              },
              "toId": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "before",
                  "conditional",
                  "depends_on",
                  "exclusive",
                  "parallel"
                ],
                "type": "string"
              },
              "condition": {
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "fromId",
              "id",
              "kind",
              "toId"
            ]
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "constraints",
        "coverage",
        "intents",
        "relations",
        "schemaVersion",
        "scope",
        "unresolved"
      ]
    },
    "fieldResults": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "container": {
            "enum": [
              "extensions",
              "facts",
              "inputs"
            ],
            "type": "string"
          },
          "intentId": {
            "allOf": [
              {
                "anyOf": [
                  {
                    "type": "null"
                  },
                  {
                    "type": "string"
                  }
                ]
              }
            ]
          },
          "field": {
            "type": "string"
          },
          "path": {
            "type": "string"
          },
          "trigger": {
            "enum": [
              "invalidation",
              "selection"
            ],
            "type": "string"
          },
          "status": {
            "enum": [
              "explicit_null",
              "invalid",
              "invalidated",
              "not_applicable",
              "not_provided",
              "present",
              "removed",
              "unknown"
            ],
            "type": "string"
          },
          "explanation": {
            "type": "string"
          },
          "rawText": {
            "type": "string"
          },
          "sourceRefs": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          }
        },
        "additionalProperties": false,
        "required": [
          "container",
          "field",
          "intentId",
          "path",
          "status",
          "trigger"
        ]
      }
    },
    "issues": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "container": {
            "enum": [
              "extensions",
              "facts",
              "inputs"
            ],
            "type": "string"
          },
          "id": {
            "type": "string"
          },
          "code": {
            "type": "string"
          },
          "category": {
            "enum": [
              "ambiguity",
              "conflict",
              "context",
              "data",
              "missing"
            ],
            "type": "string"
          },
          "message": {
            "type": "string"
          },
          "intentId": {
            "type": "string"
          },
          "field": {
            "type": "string"
          },
          "path": {
            "type": "string"
          },
          "sourceRefs": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          },
          "candidates": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "id": {
                  "type": "string"
                },
                "description": {
                  "type": "string"
                },
                "intentId": {
                  "type": "string"
                },
                "sourceRefs": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "properties": {
                      "root": {
                        "enum": [
                          "baseline",
                          "context",
                          "extensionSchema",
                          "input",
                          "referenceTime",
                          "schema",
                          "semantics"
                        ],
                        "type": "string"
                      },
                      "pointer": {
                        "type": "string"
                      },
                      "quote": {
                        "type": "string"
                      }
                    },
                    "additionalProperties": false,
                    "required": [
                      "pointer",
                      "root"
                    ]
                  }
                }
              },
              "additionalProperties": false,
              "required": [
                "description",
                "id",
                "sourceRefs"
              ]
            }
          },
          "questions": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "question": {
                  "type": "string"
                },
                "optionIds": {
                  "type": "array",
                  "items": {
                    "type": "string"
                  }
                }
              },
              "additionalProperties": false,
              "required": [
                "question"
              ]
            }
          },
          "clarification": {
            "$ref": "#/definitions/D5"
          }
        },
        "additionalProperties": false,
        "required": [
          "category",
          "code",
          "id",
          "message"
        ]
      }
    },
    "inferences": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "target": {
            "type": "string"
          },
          "candidate": {
            "$ref": "#/definitions/D3"
          },
          "explanation": {
            "type": "string"
          },
          "sourceRefs": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          }
        },
        "additionalProperties": false,
        "required": [
          "explanation",
          "sourceRefs",
          "target"
        ]
      }
    },
    "suggestions": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "kind": {
            "enum": [
              "clarification",
              "conflict_warning",
              "semantic_improvement"
            ],
            "type": "string"
          },
          "text": {
            "type": "string"
          },
          "relatesTo": {
            "type": "array",
            "items": {
              "type": "string"
            }
          }
        },
        "additionalProperties": false,
        "required": [
          "kind",
          "text"
        ]
      }
    },
    "evidence": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "target": {
            "type": "string"
          },
          "sourceRefs": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          }
        },
        "additionalProperties": false,
        "required": [
          "sourceRefs",
          "target"
        ]
      }
    },
    "diagnostics": {
      "type": "object",
      "properties": {
        "durationMs": {
          "type": "number"
        },
        "modelCallCount": {
          "type": "number"
        }
      },
      "additionalProperties": false
    },
    "input": {
      "type": "string"
    },
    "turn": {
      "type": "object",
      "properties": {
        "kind": {
          "enum": [
            "amendment",
            "answer",
            "confirmation",
            "mixed",
            "rejection",
            "request",
            "statement",
            "unclear",
            "withdrawal"
          ],
          "type": "string"
        },
        "normalizedInput": {
          "type": "string"
        },
        "clarificationResults": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "answerRef": {
                "$ref": "#/definitions/D12"
              },
              "status": {
                "enum": [
                  "declined",
                  "resolved",
                  "unresolved"
                ],
                "type": "string"
              },
              "selectedOptionId": {
                "type": "string"
              },
              "fieldEffect": {
                "type": "object",
                "properties": {
                  "fieldResultPointer": {
                    "type": "string"
                  },
                  "valuePointer": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "fieldResultPointer",
                  "valuePointer"
                ]
              }
            },
            "additionalProperties": false,
            "required": [
              "answerRef",
              "status"
            ]
          }
        },
        "intentIds": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "changes": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D13"
          }
        },
        "facts": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D3"
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "changes",
        "clarificationResults",
        "facts",
        "intentIds",
        "kind",
        "normalizedInput"
      ]
    }
  },
  "required": [
    "effective",
    "fieldResults",
    "inferences",
    "input",
    "issues",
    "schemaVersion",
    "status",
    "turn"
  ],
  "definitions": {
    "D0": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "global"
            }
          },
          "additionalProperties": false,
          "required": [
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "intent",
                "phase"
              ],
              "type": "string"
            },
            "intentId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "target"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "referenceId",
            "type"
          ]
        }
      ]
    },
    "D1": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "comparison"
            },
            "left": {
              "$ref": "#/definitions/D2"
            },
            "operator": {
              "enum": [
                "eq",
                "gt",
                "gte",
                "lt",
                "lte",
                "neq"
              ],
              "type": "string"
            },
            "right": {
              "$ref": "#/definitions/D2"
            }
          },
          "additionalProperties": false,
          "required": [
            "left",
            "operator",
            "right",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "all",
                "any"
              ],
              "type": "string"
            },
            "items": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D1"
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "items",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "not"
            },
            "item": {
              "$ref": "#/definitions/D1"
            }
          },
          "additionalProperties": false,
          "required": [
            "item",
            "type"
          ]
        }
      ]
    },
    "D2": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "literal"
            },
            "value": {
              "$ref": "#/definitions/D3"
            }
          },
          "additionalProperties": false,
          "required": [
            "type",
            "value"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "input"
            },
            "intentId": {
              "type": "string"
            },
            "path": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "path",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "source"
            },
            "ref": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          },
          "additionalProperties": false,
          "required": [
            "ref",
            "type"
          ]
        }
      ]
    },
    "D3": {
      "anyOf": [
        {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D3"
          }
        },
        {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D3"
          }
        },
        {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                },
                {
                  "type": "number"
                },
                {
                  "type": "boolean"
                }
              ]
            }
          ]
        }
      ]
    },
    "D4": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "domain": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "action": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "target": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "goal": {
          "type": "string"
        },
        "understanding": {
          "enum": [
            "ambiguous",
            "clear",
            "conflicted",
            "incomplete"
          ],
          "type": "string"
        },
        "constraints": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "precondition",
                  "preference",
                  "prohibition",
                  "requirement"
                ],
                "type": "string"
              },
              "text": {
                "type": "string"
              },
              "scope": {
                "$ref": "#/definitions/D0"
              },
              "expression": {
                "$ref": "#/definitions/D1"
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "scope",
              "text"
            ]
          }
        },
        "inputs": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D3"
          }
        },
        "optional": {
          "type": "boolean"
        },
        "expectedOutput": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "references": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "entity",
                  "intent",
                  "source"
                ],
                "type": "string"
              },
              "ref": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "resolved": {
                "type": "boolean"
              },
              "description": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "ref",
              "resolved"
            ]
          }
        },
        "children": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D4"
          }
        },
        "extensions": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D3"
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "action",
        "children",
        "constraints",
        "domain",
        "extensions",
        "goal",
        "id",
        "inputs",
        "references",
        "target",
        "understanding"
      ]
    },
    "D5": {
      "anyOf": [
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "basis": {
              "$ref": "#/definitions/D6"
            },
            "questionIndex": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "target": {
              "$ref": "#/definitions/D7"
            },
            "binding": {
              "$ref": "#/definitions/D11"
            }
          },
          "required": [
            "basis",
            "questionIndex",
            "target"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "basis": {
              "$ref": "#/definitions/D6"
            },
            "questionIndex": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "target": {
              "type": "object",
              "properties": {
                "kind": {
                  "type": "string",
                  "const": "supplied"
                },
                "label": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "kind",
                "label"
              ]
            },
            "binding": {
              "$ref": "#/definitions/D11"
            }
          },
          "required": [
            "basis",
            "binding",
            "questionIndex",
            "target"
          ]
        }
      ]
    },
    "D6": {
      "enum": [
        "declared",
        "formal",
        "proposed"
      ],
      "type": "string"
    },
    "D7": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "field"
            },
            "location": {
              "$ref": "#/definitions/D8"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "location"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "reference"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "kind",
            "referenceId"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "facet"
            },
            "intentId": {
              "type": "string"
            },
            "facet": {
              "$ref": "#/definitions/D9"
            }
          },
          "additionalProperties": false,
          "required": [
            "facet",
            "intentId",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "constraint"
            },
            "constraintId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "constraintId",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "proposedValue"
            },
            "owner": {
              "$ref": "#/definitions/D10"
            },
            "label": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "label",
            "owner"
          ]
        }
      ]
    },
    "D8": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "container": {
          "enum": [
            "extensions",
            "facts",
            "inputs"
          ],
          "type": "string"
        },
        "intentId": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "field": {
          "type": "string"
        },
        "path": {
          "type": "string"
        }
      },
      "required": [
        "container",
        "field",
        "intentId",
        "path"
      ]
    },
    "D9": {
      "enum": [
        "action",
        "domain",
        "target"
      ],
      "type": "string"
    },
    "D10": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "enum": [
                "constraint",
                "intent"
              ],
              "type": "string"
            },
            "id": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "id",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "root"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind"
          ]
        }
      ]
    },
    "D11": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "scopeRef": {
          "minLength": 1,
          "type": "string"
        },
        "ref": {
          "minLength": 1,
          "type": "string"
        },
        "revision": {
          "type": "integer",
          "minimum": 1,
          "maximum": 9007199254740991
        }
      },
      "required": [
        "ref",
        "revision",
        "scopeRef"
      ]
    },
    "D12": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "kind": {
          "type": "string",
          "const": "answer"
        },
        "scopeRef": {
          "minLength": 1,
          "type": "string"
        },
        "ref": {
          "minLength": 1,
          "type": "string"
        },
        "revision": {
          "type": "integer",
          "minimum": 1,
          "maximum": 9007199254740991
        }
      },
      "required": [
        "kind",
        "ref",
        "revision",
        "scopeRef"
      ]
    },
    "D13": {
      "anyOf": [
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "operation": {
              "enum": [
                "add",
                "confirm",
                "modify",
                "reject",
                "withdraw"
              ],
              "type": "string"
            },
            "target": {
              "$ref": "#/definitions/D14"
            },
            "description": {
              "type": "string"
            },
            "sourceRefs": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "root": {
                    "enum": [
                      "baseline",
                      "context",
                      "extensionSchema",
                      "input",
                      "referenceTime",
                      "schema",
                      "semantics"
                    ],
                    "type": "string"
                  },
                  "pointer": {
                    "type": "string"
                  },
                  "quote": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "pointer",
                  "root"
                ]
              }
            },
            "effect": {
              "type": "string",
              "const": "applied"
            },
            "deltas": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D15"
              }
            }
          },
          "required": [
            "description",
            "effect",
            "operation",
            "sourceRefs",
            "target"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "operation": {
              "enum": [
                "add",
                "confirm",
                "modify",
                "reject",
                "withdraw"
              ],
              "type": "string"
            },
            "target": {
              "$ref": "#/definitions/D14"
            },
            "description": {
              "type": "string"
            },
            "sourceRefs": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "root": {
                    "enum": [
                      "baseline",
                      "context",
                      "extensionSchema",
                      "input",
                      "referenceTime",
                      "schema",
                      "semantics"
                    ],
                    "type": "string"
                  },
                  "pointer": {
                    "type": "string"
                  },
                  "quote": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "pointer",
                  "root"
                ]
              }
            },
            "effect": {
              "type": "string",
              "const": "conditional"
            },
            "conditionId": {
              "type": "string"
            }
          },
          "required": [
            "conditionId",
            "description",
            "effect",
            "operation",
            "sourceRefs",
            "target"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "operation": {
              "enum": [
                "add",
                "confirm",
                "modify",
                "reject",
                "withdraw"
              ],
              "type": "string"
            },
            "target": {
              "$ref": "#/definitions/D14"
            },
            "description": {
              "type": "string"
            },
            "sourceRefs": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "root": {
                    "enum": [
                      "baseline",
                      "context",
                      "extensionSchema",
                      "input",
                      "referenceTime",
                      "schema",
                      "semantics"
                    ],
                    "type": "string"
                  },
                  "pointer": {
                    "type": "string"
                  },
                  "quote": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "pointer",
                  "root"
                ]
              }
            },
            "effect": {
              "type": "string",
              "const": "unresolved"
            },
            "conditionId": {
              "type": "string"
            }
          },
          "required": [
            "description",
            "effect",
            "operation",
            "sourceRefs",
            "target"
          ]
        }
      ]
    },
    "D14": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "enum": [
                "constraint",
                "intent",
                "relation"
              ],
              "type": "string"
            },
            "id": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "id",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "unresolved"
            },
            "description": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "description",
            "kind"
          ]
        }
      ]
    },
    "D15": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "path": {
              "type": "string"
            },
            "operation": {
              "type": "string",
              "const": "set"
            },
            "before": {
              "$ref": "#/definitions/D3"
            },
            "after": {
              "$ref": "#/definitions/D3"
            }
          },
          "additionalProperties": false,
          "required": [
            "after",
            "operation",
            "path"
          ]
        },
        {
          "type": "object",
          "properties": {
            "path": {
              "type": "string"
            },
            "operation": {
              "type": "string",
              "const": "remove"
            },
            "before": {
              "$ref": "#/definitions/D3"
            }
          },
          "additionalProperties": false,
          "required": [
            "operation",
            "path"
          ]
        }
      ]
    }
  },
  "$schema": "http://json-schema.org/draft-07/schema#"
} as const;
export const INTENT_RESULT_SCHEMA = {
  "anyOf": [
    {
      "$ref": "#/definitions/D0"
    },
    {
      "$ref": "#/definitions/D17"
    }
  ],
  "definitions": {
    "D0": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "schemaVersion": {
          "type": "string",
          "const": "3.0"
        },
        "status": {
          "enum": [
            "complete",
            "partial"
          ],
          "type": "string"
        },
        "effective": {
          "type": "object",
          "properties": {
            "schemaVersion": {
              "type": "string",
              "const": "3.0"
            },
            "coverage": {
              "enum": [
                "complete",
                "partial",
                "unavailable"
              ],
              "type": "string"
            },
            "scope": {
              "enum": [
                "current_request",
                "provided_materials"
              ],
              "type": "string"
            },
            "intents": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D5"
              }
            },
            "constraints": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "precondition",
                      "preference",
                      "prohibition",
                      "requirement"
                    ],
                    "type": "string"
                  },
                  "text": {
                    "type": "string"
                  },
                  "scope": {
                    "$ref": "#/definitions/D1"
                  },
                  "expression": {
                    "$ref": "#/definitions/D2"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "id",
                  "kind",
                  "scope",
                  "text"
                ]
              }
            },
            "unresolved": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "relations": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "fromId": {
                    "type": "string"
                  },
                  "toId": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "before",
                      "conditional",
                      "depends_on",
                      "exclusive",
                      "parallel"
                    ],
                    "type": "string"
                  },
                  "condition": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "fromId",
                  "id",
                  "kind",
                  "toId"
                ]
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "constraints",
            "coverage",
            "intents",
            "relations",
            "schemaVersion",
            "scope",
            "unresolved"
          ]
        },
        "fieldResults": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "container": {
                "enum": [
                  "extensions",
                  "facts",
                  "inputs"
                ],
                "type": "string"
              },
              "intentId": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "field": {
                "type": "string"
              },
              "path": {
                "type": "string"
              },
              "trigger": {
                "enum": [
                  "invalidation",
                  "selection"
                ],
                "type": "string"
              },
              "status": {
                "enum": [
                  "explicit_null",
                  "invalid",
                  "invalidated",
                  "not_applicable",
                  "not_provided",
                  "present",
                  "removed",
                  "unknown"
                ],
                "type": "string"
              },
              "explanation": {
                "type": "string"
              },
              "rawText": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "container",
              "field",
              "intentId",
              "path",
              "status",
              "trigger"
            ]
          }
        },
        "issues": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "container": {
                "enum": [
                  "extensions",
                  "facts",
                  "inputs"
                ],
                "type": "string"
              },
              "id": {
                "type": "string"
              },
              "code": {
                "type": "string"
              },
              "category": {
                "enum": [
                  "ambiguity",
                  "conflict",
                  "context",
                  "data",
                  "missing"
                ],
                "type": "string"
              },
              "message": {
                "type": "string"
              },
              "intentId": {
                "type": "string"
              },
              "field": {
                "type": "string"
              },
              "path": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              },
              "candidates": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "id": {
                      "type": "string"
                    },
                    "description": {
                      "type": "string"
                    },
                    "intentId": {
                      "type": "string"
                    },
                    "sourceRefs": {
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "root": {
                            "enum": [
                              "baseline",
                              "context",
                              "extensionSchema",
                              "input",
                              "referenceTime",
                              "schema",
                              "semantics"
                            ],
                            "type": "string"
                          },
                          "pointer": {
                            "type": "string"
                          },
                          "quote": {
                            "type": "string"
                          }
                        },
                        "additionalProperties": false,
                        "required": [
                          "pointer",
                          "root"
                        ]
                      }
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "description",
                    "id",
                    "sourceRefs"
                  ]
                }
              },
              "questions": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "question": {
                      "type": "string"
                    },
                    "optionIds": {
                      "type": "array",
                      "items": {
                        "type": "string"
                      }
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "question"
                  ]
                }
              },
              "clarification": {
                "$ref": "#/definitions/D6"
              }
            },
            "additionalProperties": false,
            "required": [
              "category",
              "code",
              "id",
              "message"
            ]
          }
        },
        "inferences": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "target": {
                "type": "string"
              },
              "candidate": {
                "$ref": "#/definitions/D4"
              },
              "explanation": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "explanation",
              "sourceRefs",
              "target"
            ]
          }
        },
        "suggestions": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "kind": {
                "enum": [
                  "clarification",
                  "conflict_warning",
                  "semantic_improvement"
                ],
                "type": "string"
              },
              "text": {
                "type": "string"
              },
              "relatesTo": {
                "type": "array",
                "items": {
                  "type": "string"
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "kind",
              "text"
            ]
          }
        },
        "evidence": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "target": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "sourceRefs",
              "target"
            ]
          }
        },
        "diagnostics": {
          "type": "object",
          "properties": {
            "durationMs": {
              "type": "number"
            },
            "modelCallCount": {
              "type": "number"
            }
          },
          "additionalProperties": false
        },
        "input": {
          "type": "string"
        },
        "turn": {
          "type": "object",
          "properties": {
            "kind": {
              "enum": [
                "amendment",
                "answer",
                "confirmation",
                "mixed",
                "rejection",
                "request",
                "statement",
                "unclear",
                "withdrawal"
              ],
              "type": "string"
            },
            "normalizedInput": {
              "type": "string"
            },
            "clarificationResults": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "answerRef": {
                    "$ref": "#/definitions/D13"
                  },
                  "status": {
                    "enum": [
                      "declined",
                      "resolved",
                      "unresolved"
                    ],
                    "type": "string"
                  },
                  "selectedOptionId": {
                    "type": "string"
                  },
                  "fieldEffect": {
                    "type": "object",
                    "properties": {
                      "fieldResultPointer": {
                        "type": "string"
                      },
                      "valuePointer": {
                        "type": "string"
                      }
                    },
                    "additionalProperties": false,
                    "required": [
                      "fieldResultPointer",
                      "valuePointer"
                    ]
                  }
                },
                "additionalProperties": false,
                "required": [
                  "answerRef",
                  "status"
                ]
              }
            },
            "intentIds": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "changes": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D14"
              }
            },
            "facts": {
              "type": "object",
              "additionalProperties": {
                "$ref": "#/definitions/D4"
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "changes",
            "clarificationResults",
            "facts",
            "intentIds",
            "kind",
            "normalizedInput"
          ]
        }
      },
      "required": [
        "effective",
        "fieldResults",
        "inferences",
        "input",
        "issues",
        "schemaVersion",
        "status",
        "turn"
      ]
    },
    "D1": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "global"
            }
          },
          "additionalProperties": false,
          "required": [
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "intent",
                "phase"
              ],
              "type": "string"
            },
            "intentId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "target"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "referenceId",
            "type"
          ]
        }
      ]
    },
    "D2": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "comparison"
            },
            "left": {
              "$ref": "#/definitions/D3"
            },
            "operator": {
              "enum": [
                "eq",
                "gt",
                "gte",
                "lt",
                "lte",
                "neq"
              ],
              "type": "string"
            },
            "right": {
              "$ref": "#/definitions/D3"
            }
          },
          "additionalProperties": false,
          "required": [
            "left",
            "operator",
            "right",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "all",
                "any"
              ],
              "type": "string"
            },
            "items": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D2"
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "items",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "not"
            },
            "item": {
              "$ref": "#/definitions/D2"
            }
          },
          "additionalProperties": false,
          "required": [
            "item",
            "type"
          ]
        }
      ]
    },
    "D3": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "literal"
            },
            "value": {
              "$ref": "#/definitions/D4"
            }
          },
          "additionalProperties": false,
          "required": [
            "type",
            "value"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "input"
            },
            "intentId": {
              "type": "string"
            },
            "path": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "path",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "source"
            },
            "ref": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          },
          "additionalProperties": false,
          "required": [
            "ref",
            "type"
          ]
        }
      ]
    },
    "D4": {
      "anyOf": [
        {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D4"
          }
        },
        {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D4"
          }
        },
        {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                },
                {
                  "type": "number"
                },
                {
                  "type": "boolean"
                }
              ]
            }
          ]
        }
      ]
    },
    "D5": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "domain": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "action": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "target": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "goal": {
          "type": "string"
        },
        "understanding": {
          "enum": [
            "ambiguous",
            "clear",
            "conflicted",
            "incomplete"
          ],
          "type": "string"
        },
        "constraints": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "precondition",
                  "preference",
                  "prohibition",
                  "requirement"
                ],
                "type": "string"
              },
              "text": {
                "type": "string"
              },
              "scope": {
                "$ref": "#/definitions/D1"
              },
              "expression": {
                "$ref": "#/definitions/D2"
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "scope",
              "text"
            ]
          }
        },
        "inputs": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D4"
          }
        },
        "optional": {
          "type": "boolean"
        },
        "expectedOutput": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "references": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "entity",
                  "intent",
                  "source"
                ],
                "type": "string"
              },
              "ref": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "resolved": {
                "type": "boolean"
              },
              "description": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "ref",
              "resolved"
            ]
          }
        },
        "children": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D5"
          }
        },
        "extensions": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D4"
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "action",
        "children",
        "constraints",
        "domain",
        "extensions",
        "goal",
        "id",
        "inputs",
        "references",
        "target",
        "understanding"
      ]
    },
    "D6": {
      "anyOf": [
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "basis": {
              "$ref": "#/definitions/D7"
            },
            "questionIndex": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "target": {
              "$ref": "#/definitions/D8"
            },
            "binding": {
              "$ref": "#/definitions/D12"
            }
          },
          "required": [
            "basis",
            "questionIndex",
            "target"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "basis": {
              "$ref": "#/definitions/D7"
            },
            "questionIndex": {
              "type": "integer",
              "minimum": 0,
              "maximum": 9007199254740991
            },
            "target": {
              "type": "object",
              "properties": {
                "kind": {
                  "type": "string",
                  "const": "supplied"
                },
                "label": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "kind",
                "label"
              ]
            },
            "binding": {
              "$ref": "#/definitions/D12"
            }
          },
          "required": [
            "basis",
            "binding",
            "questionIndex",
            "target"
          ]
        }
      ]
    },
    "D7": {
      "enum": [
        "declared",
        "formal",
        "proposed"
      ],
      "type": "string"
    },
    "D8": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "field"
            },
            "location": {
              "$ref": "#/definitions/D9"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "location"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "reference"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "kind",
            "referenceId"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "facet"
            },
            "intentId": {
              "type": "string"
            },
            "facet": {
              "$ref": "#/definitions/D10"
            }
          },
          "additionalProperties": false,
          "required": [
            "facet",
            "intentId",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "constraint"
            },
            "constraintId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "constraintId",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "proposedValue"
            },
            "owner": {
              "$ref": "#/definitions/D11"
            },
            "label": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "label",
            "owner"
          ]
        }
      ]
    },
    "D9": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "container": {
          "enum": [
            "extensions",
            "facts",
            "inputs"
          ],
          "type": "string"
        },
        "intentId": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "field": {
          "type": "string"
        },
        "path": {
          "type": "string"
        }
      },
      "required": [
        "container",
        "field",
        "intentId",
        "path"
      ]
    },
    "D10": {
      "enum": [
        "action",
        "domain",
        "target"
      ],
      "type": "string"
    },
    "D11": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "enum": [
                "constraint",
                "intent"
              ],
              "type": "string"
            },
            "id": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "id",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "root"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind"
          ]
        }
      ]
    },
    "D12": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "scopeRef": {
          "minLength": 1,
          "type": "string"
        },
        "ref": {
          "minLength": 1,
          "type": "string"
        },
        "revision": {
          "type": "integer",
          "minimum": 1,
          "maximum": 9007199254740991
        }
      },
      "required": [
        "ref",
        "revision",
        "scopeRef"
      ]
    },
    "D13": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "kind": {
          "type": "string",
          "const": "answer"
        },
        "scopeRef": {
          "minLength": 1,
          "type": "string"
        },
        "ref": {
          "minLength": 1,
          "type": "string"
        },
        "revision": {
          "type": "integer",
          "minimum": 1,
          "maximum": 9007199254740991
        }
      },
      "required": [
        "kind",
        "ref",
        "revision",
        "scopeRef"
      ]
    },
    "D14": {
      "anyOf": [
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "operation": {
              "enum": [
                "add",
                "confirm",
                "modify",
                "reject",
                "withdraw"
              ],
              "type": "string"
            },
            "target": {
              "$ref": "#/definitions/D15"
            },
            "description": {
              "type": "string"
            },
            "sourceRefs": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "root": {
                    "enum": [
                      "baseline",
                      "context",
                      "extensionSchema",
                      "input",
                      "referenceTime",
                      "schema",
                      "semantics"
                    ],
                    "type": "string"
                  },
                  "pointer": {
                    "type": "string"
                  },
                  "quote": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "pointer",
                  "root"
                ]
              }
            },
            "effect": {
              "type": "string",
              "const": "applied"
            },
            "deltas": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D16"
              }
            }
          },
          "required": [
            "description",
            "effect",
            "operation",
            "sourceRefs",
            "target"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "operation": {
              "enum": [
                "add",
                "confirm",
                "modify",
                "reject",
                "withdraw"
              ],
              "type": "string"
            },
            "target": {
              "$ref": "#/definitions/D15"
            },
            "description": {
              "type": "string"
            },
            "sourceRefs": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "root": {
                    "enum": [
                      "baseline",
                      "context",
                      "extensionSchema",
                      "input",
                      "referenceTime",
                      "schema",
                      "semantics"
                    ],
                    "type": "string"
                  },
                  "pointer": {
                    "type": "string"
                  },
                  "quote": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "pointer",
                  "root"
                ]
              }
            },
            "effect": {
              "type": "string",
              "const": "conditional"
            },
            "conditionId": {
              "type": "string"
            }
          },
          "required": [
            "conditionId",
            "description",
            "effect",
            "operation",
            "sourceRefs",
            "target"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "operation": {
              "enum": [
                "add",
                "confirm",
                "modify",
                "reject",
                "withdraw"
              ],
              "type": "string"
            },
            "target": {
              "$ref": "#/definitions/D15"
            },
            "description": {
              "type": "string"
            },
            "sourceRefs": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "root": {
                    "enum": [
                      "baseline",
                      "context",
                      "extensionSchema",
                      "input",
                      "referenceTime",
                      "schema",
                      "semantics"
                    ],
                    "type": "string"
                  },
                  "pointer": {
                    "type": "string"
                  },
                  "quote": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "pointer",
                  "root"
                ]
              }
            },
            "effect": {
              "type": "string",
              "const": "unresolved"
            },
            "conditionId": {
              "type": "string"
            }
          },
          "required": [
            "description",
            "effect",
            "operation",
            "sourceRefs",
            "target"
          ]
        }
      ]
    },
    "D15": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "enum": [
                "constraint",
                "intent",
                "relation"
              ],
              "type": "string"
            },
            "id": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "id",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "unresolved"
            },
            "description": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "description",
            "kind"
          ]
        }
      ]
    },
    "D16": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "path": {
              "type": "string"
            },
            "operation": {
              "type": "string",
              "const": "set"
            },
            "before": {
              "$ref": "#/definitions/D4"
            },
            "after": {
              "$ref": "#/definitions/D4"
            }
          },
          "additionalProperties": false,
          "required": [
            "after",
            "operation",
            "path"
          ]
        },
        {
          "type": "object",
          "properties": {
            "path": {
              "type": "string"
            },
            "operation": {
              "type": "string",
              "const": "remove"
            },
            "before": {
              "$ref": "#/definitions/D4"
            }
          },
          "additionalProperties": false,
          "required": [
            "operation",
            "path"
          ]
        }
      ]
    },
    "D17": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "schemaVersion": {
          "type": "string",
          "const": "3.0"
        },
        "status": {
          "enum": [
            "complete",
            "partial"
          ],
          "type": "string"
        },
        "effective": {
          "type": "object",
          "properties": {
            "schemaVersion": {
              "type": "string",
              "const": "3.0"
            },
            "coverage": {
              "enum": [
                "complete",
                "partial",
                "unavailable"
              ],
              "type": "string"
            },
            "scope": {
              "enum": [
                "current_request",
                "provided_materials"
              ],
              "type": "string"
            },
            "intents": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D5"
              }
            },
            "constraints": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "precondition",
                      "preference",
                      "prohibition",
                      "requirement"
                    ],
                    "type": "string"
                  },
                  "text": {
                    "type": "string"
                  },
                  "scope": {
                    "$ref": "#/definitions/D1"
                  },
                  "expression": {
                    "$ref": "#/definitions/D2"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "id",
                  "kind",
                  "scope",
                  "text"
                ]
              }
            },
            "unresolved": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "relations": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "id": {
                    "type": "string"
                  },
                  "fromId": {
                    "type": "string"
                  },
                  "toId": {
                    "type": "string"
                  },
                  "kind": {
                    "enum": [
                      "before",
                      "conditional",
                      "depends_on",
                      "exclusive",
                      "parallel"
                    ],
                    "type": "string"
                  },
                  "condition": {
                    "type": "string"
                  }
                },
                "additionalProperties": false,
                "required": [
                  "fromId",
                  "id",
                  "kind",
                  "toId"
                ]
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "constraints",
            "coverage",
            "intents",
            "relations",
            "schemaVersion",
            "scope",
            "unresolved"
          ]
        },
        "fieldResults": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "container": {
                "enum": [
                  "extensions",
                  "facts",
                  "inputs"
                ],
                "type": "string"
              },
              "intentId": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "field": {
                "type": "string"
              },
              "path": {
                "type": "string"
              },
              "trigger": {
                "enum": [
                  "invalidation",
                  "selection"
                ],
                "type": "string"
              },
              "status": {
                "enum": [
                  "explicit_null",
                  "invalid",
                  "invalidated",
                  "not_applicable",
                  "not_provided",
                  "present",
                  "removed",
                  "unknown"
                ],
                "type": "string"
              },
              "explanation": {
                "type": "string"
              },
              "rawText": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "container",
              "field",
              "intentId",
              "path",
              "status",
              "trigger"
            ]
          }
        },
        "issues": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "container": {
                "enum": [
                  "extensions",
                  "facts",
                  "inputs"
                ],
                "type": "string"
              },
              "id": {
                "type": "string"
              },
              "code": {
                "type": "string"
              },
              "category": {
                "enum": [
                  "ambiguity",
                  "conflict",
                  "context",
                  "data",
                  "missing"
                ],
                "type": "string"
              },
              "message": {
                "type": "string"
              },
              "intentId": {
                "type": "string"
              },
              "field": {
                "type": "string"
              },
              "path": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              },
              "candidates": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "id": {
                      "type": "string"
                    },
                    "description": {
                      "type": "string"
                    },
                    "intentId": {
                      "type": "string"
                    },
                    "sourceRefs": {
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "root": {
                            "enum": [
                              "baseline",
                              "context",
                              "extensionSchema",
                              "input",
                              "referenceTime",
                              "schema",
                              "semantics"
                            ],
                            "type": "string"
                          },
                          "pointer": {
                            "type": "string"
                          },
                          "quote": {
                            "type": "string"
                          }
                        },
                        "additionalProperties": false,
                        "required": [
                          "pointer",
                          "root"
                        ]
                      }
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "description",
                    "id",
                    "sourceRefs"
                  ]
                }
              },
              "questions": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "question": {
                      "type": "string"
                    },
                    "optionIds": {
                      "type": "array",
                      "items": {
                        "type": "string"
                      }
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "question"
                  ]
                }
              },
              "clarification": {
                "$ref": "#/definitions/D6"
              }
            },
            "additionalProperties": false,
            "required": [
              "category",
              "code",
              "id",
              "message"
            ]
          }
        },
        "inferences": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "target": {
                "type": "string"
              },
              "candidate": {
                "$ref": "#/definitions/D4"
              },
              "explanation": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "explanation",
              "sourceRefs",
              "target"
            ]
          }
        },
        "suggestions": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "kind": {
                "enum": [
                  "clarification",
                  "conflict_warning",
                  "semantic_improvement"
                ],
                "type": "string"
              },
              "text": {
                "type": "string"
              },
              "relatesTo": {
                "type": "array",
                "items": {
                  "type": "string"
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "kind",
              "text"
            ]
          }
        },
        "evidence": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "target": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "sourceRefs",
              "target"
            ]
          }
        },
        "diagnostics": {
          "type": "object",
          "properties": {
            "durationMs": {
              "type": "number"
            },
            "modelCallCount": {
              "type": "number"
            }
          },
          "additionalProperties": false
        },
        "turn": {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "facts": {
              "type": "object",
              "additionalProperties": {
                "$ref": "#/definitions/D4"
              }
            },
            "clarificationResults": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "answerRef": {
                    "$ref": "#/definitions/D13"
                  },
                  "status": {
                    "enum": [
                      "declined",
                      "resolved",
                      "unresolved"
                    ],
                    "type": "string"
                  },
                  "selectedOptionId": {
                    "type": "string"
                  },
                  "fieldEffect": {
                    "type": "object",
                    "properties": {
                      "fieldResultPointer": {
                        "type": "string"
                      },
                      "valuePointer": {
                        "type": "string"
                      }
                    },
                    "additionalProperties": false,
                    "required": [
                      "fieldResultPointer",
                      "valuePointer"
                    ]
                  }
                },
                "additionalProperties": false,
                "required": [
                  "answerRef",
                  "status"
                ]
              }
            },
            "intentIds": {
              "type": "array",
              "items": {
                "type": "string"
              }
            },
            "kind": {
              "type": "string",
              "const": "answer"
            },
            "changes": {
              "type": "array",
              "minItems": 0,
              "maxItems": 0
            }
          },
          "required": [
            "changes",
            "clarificationResults",
            "facts",
            "intentIds",
            "kind"
          ]
        }
      },
      "required": [
        "effective",
        "fieldResults",
        "inferences",
        "issues",
        "schemaVersion",
        "status",
        "turn"
      ]
    }
  },
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object"
} as const;
export const BASELINE_SCHEMA = {
  "type": "object",
  "properties": {
    "schemaVersion": {
      "type": "string",
      "const": "3.0"
    },
    "coverage": {
      "enum": [
        "complete",
        "partial",
        "unavailable"
      ],
      "type": "string"
    },
    "scope": {
      "enum": [
        "current_request",
        "provided_materials"
      ],
      "type": "string"
    },
    "intents": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/D4"
      }
    },
    "constraints": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "kind": {
            "enum": [
              "precondition",
              "preference",
              "prohibition",
              "requirement"
            ],
            "type": "string"
          },
          "text": {
            "type": "string"
          },
          "scope": {
            "$ref": "#/definitions/D0"
          },
          "expression": {
            "$ref": "#/definitions/D1"
          }
        },
        "additionalProperties": false,
        "required": [
          "id",
          "kind",
          "scope",
          "text"
        ]
      }
    },
    "unresolved": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "relations": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "fromId": {
            "type": "string"
          },
          "toId": {
            "type": "string"
          },
          "kind": {
            "enum": [
              "before",
              "conditional",
              "depends_on",
              "exclusive",
              "parallel"
            ],
            "type": "string"
          },
          "condition": {
            "type": "string"
          }
        },
        "additionalProperties": false,
        "required": [
          "fromId",
          "id",
          "kind",
          "toId"
        ]
      }
    }
  },
  "additionalProperties": false,
  "required": [
    "constraints",
    "coverage",
    "intents",
    "relations",
    "schemaVersion",
    "scope",
    "unresolved"
  ],
  "definitions": {
    "D0": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "global"
            }
          },
          "additionalProperties": false,
          "required": [
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "intent",
                "phase"
              ],
              "type": "string"
            },
            "intentId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "target"
            },
            "intentId": {
              "type": "string"
            },
            "referenceId": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "referenceId",
            "type"
          ]
        }
      ]
    },
    "D1": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "comparison"
            },
            "left": {
              "$ref": "#/definitions/D2"
            },
            "operator": {
              "enum": [
                "eq",
                "gt",
                "gte",
                "lt",
                "lte",
                "neq"
              ],
              "type": "string"
            },
            "right": {
              "$ref": "#/definitions/D2"
            }
          },
          "additionalProperties": false,
          "required": [
            "left",
            "operator",
            "right",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "enum": [
                "all",
                "any"
              ],
              "type": "string"
            },
            "items": {
              "type": "array",
              "items": {
                "$ref": "#/definitions/D1"
              }
            }
          },
          "additionalProperties": false,
          "required": [
            "items",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "not"
            },
            "item": {
              "$ref": "#/definitions/D1"
            }
          },
          "additionalProperties": false,
          "required": [
            "item",
            "type"
          ]
        }
      ]
    },
    "D2": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "literal"
            },
            "value": {
              "$ref": "#/definitions/D3"
            }
          },
          "additionalProperties": false,
          "required": [
            "type",
            "value"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "input"
            },
            "intentId": {
              "type": "string"
            },
            "path": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "path",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "source"
            },
            "ref": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          },
          "additionalProperties": false,
          "required": [
            "ref",
            "type"
          ]
        }
      ]
    },
    "D3": {
      "anyOf": [
        {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D3"
          }
        },
        {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D3"
          }
        },
        {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                },
                {
                  "type": "number"
                },
                {
                  "type": "boolean"
                }
              ]
            }
          ]
        }
      ]
    },
    "D4": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string"
        },
        "domain": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "action": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "target": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "goal": {
          "type": "string"
        },
        "understanding": {
          "enum": [
            "ambiguous",
            "clear",
            "conflicted",
            "incomplete"
          ],
          "type": "string"
        },
        "constraints": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "precondition",
                  "preference",
                  "prohibition",
                  "requirement"
                ],
                "type": "string"
              },
              "text": {
                "type": "string"
              },
              "scope": {
                "$ref": "#/definitions/D0"
              },
              "expression": {
                "$ref": "#/definitions/D1"
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "scope",
              "text"
            ]
          }
        },
        "inputs": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D3"
          }
        },
        "optional": {
          "type": "boolean"
        },
        "expectedOutput": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "references": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "kind": {
                "enum": [
                  "entity",
                  "intent",
                  "source"
                ],
                "type": "string"
              },
              "ref": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "resolved": {
                "type": "boolean"
              },
              "description": {
                "type": "string"
              },
              "sourceRefs": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "id",
              "kind",
              "ref",
              "resolved"
            ]
          }
        },
        "children": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D4"
          }
        },
        "extensions": {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D3"
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "action",
        "children",
        "constraints",
        "domain",
        "extensions",
        "goal",
        "id",
        "inputs",
        "references",
        "target",
        "understanding"
      ]
    }
  },
  "$schema": "http://json-schema.org/draft-07/schema#"
} as const;
export const CANDIDATE_SCHEMA = {
  "type": "object",
  "properties": {
    "version": {
      "type": "string",
      "const": "candidate-3"
    },
    "kind": {
      "enum": [
        "amendment",
        "answer",
        "confirmation",
        "mixed",
        "rejection",
        "request",
        "statement",
        "unclear",
        "withdrawal"
      ],
      "type": "string"
    },
    "normalizedInput": {
      "type": "string"
    },
    "relatedKeys": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "historyCoverage": {
      "enum": [
        "complete",
        "partial",
        "unavailable"
      ],
      "type": "string"
    },
    "usedHistory": {
      "type": "boolean"
    },
    "messages": {
      "$ref": "#/definitions/D0"
    },
    "nodes": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/D1"
      }
    },
    "constraints": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/D2"
      }
    },
    "references": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/D3"
      }
    },
    "relations": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/D4"
      }
    },
    "priorTargets": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "kind": {
            "enum": [
              "constraint",
              "intent",
              "relation"
            ],
            "type": "string"
          },
          "key": {
            "type": "string"
          },
          "priorRef": {
            "type": "object",
            "properties": {
              "root": {
                "enum": [
                  "baseline",
                  "context",
                  "extensionSchema",
                  "input",
                  "referenceTime",
                  "schema",
                  "semantics"
                ],
                "type": "string"
              },
              "pointer": {
                "type": "string"
              },
              "quote": {
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "pointer",
              "root"
            ]
          }
        },
        "additionalProperties": false,
        "required": [
          "key",
          "kind",
          "priorRef"
        ]
      }
    },
    "changes": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/D5"
      }
    },
    "observations": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/D6"
      }
    },
    "issues": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/D7"
      }
    },
    "answers": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "answerRef": {
            "$ref": "#/definitions/D13"
          },
          "field": {
            "type": "object",
            "properties": {
              "ownerKey": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "container": {
                "enum": [
                  "extensions",
                  "facts",
                  "inputs"
                ],
                "type": "string"
              },
              "field": {
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "container",
              "field",
              "ownerKey"
            ]
          },
          "interpretation": {
            "type": "object",
            "properties": {
              "explanation": {
                "pattern": "\\S",
                "type": "string"
              },
              "sources": {
                "minItems": 1,
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              },
              "optionId": {
                "minLength": 1,
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "explanation",
              "sources"
            ]
          }
        },
        "additionalProperties": false,
        "required": [
          "answerRef"
        ]
      }
    },
    "inferences": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "target": {
            "$ref": "#/definitions/D14"
          },
          "candidateJson": {
            "allOf": [
              {
                "anyOf": [
                  {
                    "type": "null"
                  },
                  {
                    "type": "string"
                  }
                ]
              }
            ]
          },
          "explanation": {
            "type": "string"
          },
          "sources": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          }
        },
        "additionalProperties": false,
        "required": [
          "candidateJson",
          "explanation",
          "sources",
          "target"
        ]
      }
    },
    "evidence": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "target": {
            "$ref": "#/definitions/D14"
          },
          "sources": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          }
        },
        "additionalProperties": false,
        "required": [
          "sources",
          "target"
        ]
      }
    },
    "suggestions": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "kind": {
            "enum": [
              "clarification",
              "conflict_warning",
              "semantic_improvement"
            ],
            "type": "string"
          },
          "text": {
            "type": "string"
          },
          "relatesTo": {
            "type": "array",
            "items": {
              "type": "string"
            }
          }
        },
        "additionalProperties": false,
        "required": [
          "kind",
          "relatesTo",
          "text"
        ]
      }
    }
  },
  "additionalProperties": false,
  "required": [
    "changes",
    "constraints",
    "evidence",
    "historyCoverage",
    "inferences",
    "issues",
    "kind",
    "messages",
    "nodes",
    "normalizedInput",
    "observations",
    "priorTargets",
    "references",
    "relatedKeys",
    "relations",
    "suggestions",
    "usedHistory",
    "version"
  ],
  "definitions": {
    "D0": {
      "type": "object",
      "properties": {
        "changed": {
          "type": "string"
        },
        "notApplicable": {
          "type": "string"
        },
        "noValue": {
          "type": "string"
        },
        "noDeclaration": {
          "type": "string"
        },
        "explicitNull": {
          "type": "string"
        },
        "invalid": {
          "type": "string"
        },
        "open": {
          "type": "string"
        },
        "mixed": {
          "type": "string"
        },
        "semanticUnknown": {
          "type": "string"
        },
        "unresolved": {
          "type": "string"
        },
        "relationConflict": {
          "type": "string"
        }
      },
      "additionalProperties": false,
      "required": [
        "changed",
        "explicitNull",
        "invalid",
        "mixed",
        "noDeclaration",
        "noValue",
        "notApplicable",
        "open",
        "relationConflict",
        "semanticUnknown",
        "unresolved"
      ]
    },
    "D1": {
      "type": "object",
      "properties": {
        "key": {
          "type": "string"
        },
        "parentKey": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "priorRef": {
          "anyOf": [
            {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            },
            {
              "type": "null"
            }
          ]
        },
        "domain": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "action": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "target": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "goal": {
          "type": "string"
        },
        "understanding": {
          "enum": [
            "ambiguous",
            "clear",
            "conflicted",
            "incomplete"
          ],
          "type": "string"
        },
        "optional": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "boolean"
                }
              ]
            }
          ]
        },
        "expectedOutput": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "sources": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "root": {
                "enum": [
                  "baseline",
                  "context",
                  "extensionSchema",
                  "input",
                  "referenceTime",
                  "schema",
                  "semantics"
                ],
                "type": "string"
              },
              "pointer": {
                "type": "string"
              },
              "quote": {
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "pointer",
              "root"
            ]
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "action",
        "domain",
        "expectedOutput",
        "goal",
        "key",
        "optional",
        "parentKey",
        "priorRef",
        "sources",
        "target",
        "understanding"
      ]
    },
    "D2": {
      "type": "object",
      "properties": {
        "key": {
          "type": "string"
        },
        "priorRef": {
          "anyOf": [
            {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            },
            {
              "type": "null"
            }
          ]
        },
        "ownerKey": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "scope": {
          "enum": [
            "global",
            "intent",
            "phase",
            "target"
          ],
          "type": "string"
        },
        "referenceKey": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "kind": {
          "enum": [
            "precondition",
            "preference",
            "prohibition",
            "requirement"
          ],
          "type": "string"
        },
        "text": {
          "type": "string"
        },
        "expressionJson": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "sources": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "root": {
                "enum": [
                  "baseline",
                  "context",
                  "extensionSchema",
                  "input",
                  "referenceTime",
                  "schema",
                  "semantics"
                ],
                "type": "string"
              },
              "pointer": {
                "type": "string"
              },
              "quote": {
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "pointer",
              "root"
            ]
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "expressionJson",
        "key",
        "kind",
        "ownerKey",
        "priorRef",
        "referenceKey",
        "scope",
        "sources",
        "text"
      ]
    },
    "D3": {
      "type": "object",
      "properties": {
        "key": {
          "type": "string"
        },
        "ownerKey": {
          "type": "string"
        },
        "priorRef": {
          "anyOf": [
            {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            },
            {
              "type": "null"
            }
          ]
        },
        "kind": {
          "enum": [
            "entity",
            "intent",
            "source"
          ],
          "type": "string"
        },
        "intentKey": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "entityRef": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "resolved": {
          "type": "boolean"
        },
        "description": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "sources": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "root": {
                "enum": [
                  "baseline",
                  "context",
                  "extensionSchema",
                  "input",
                  "referenceTime",
                  "schema",
                  "semantics"
                ],
                "type": "string"
              },
              "pointer": {
                "type": "string"
              },
              "quote": {
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "pointer",
              "root"
            ]
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "description",
        "entityRef",
        "intentKey",
        "key",
        "kind",
        "ownerKey",
        "priorRef",
        "resolved",
        "sources"
      ]
    },
    "D4": {
      "type": "object",
      "properties": {
        "key": {
          "type": "string"
        },
        "priorRef": {
          "anyOf": [
            {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            },
            {
              "type": "null"
            }
          ]
        },
        "fromKey": {
          "type": "string"
        },
        "toKey": {
          "type": "string"
        },
        "kind": {
          "enum": [
            "before",
            "conditional",
            "depends_on",
            "exclusive",
            "parallel"
          ],
          "type": "string"
        },
        "condition": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "sources": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "root": {
                "enum": [
                  "baseline",
                  "context",
                  "extensionSchema",
                  "input",
                  "referenceTime",
                  "schema",
                  "semantics"
                ],
                "type": "string"
              },
              "pointer": {
                "type": "string"
              },
              "quote": {
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "pointer",
              "root"
            ]
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "condition",
        "fromKey",
        "key",
        "kind",
        "priorRef",
        "sources",
        "toKey"
      ]
    },
    "D5": {
      "type": "object",
      "properties": {
        "operation": {
          "enum": [
            "add",
            "confirm",
            "modify",
            "reject",
            "withdraw"
          ],
          "type": "string"
        },
        "effect": {
          "enum": [
            "applied",
            "conditional",
            "unresolved"
          ],
          "type": "string"
        },
        "targetKind": {
          "enum": [
            "constraint",
            "intent",
            "relation",
            "unresolved"
          ],
          "type": "string"
        },
        "targetKey": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "conditionKey": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "description": {
          "type": "string"
        },
        "sources": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "root": {
                "enum": [
                  "baseline",
                  "context",
                  "extensionSchema",
                  "input",
                  "referenceTime",
                  "schema",
                  "semantics"
                ],
                "type": "string"
              },
              "pointer": {
                "type": "string"
              },
              "quote": {
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "pointer",
              "root"
            ]
          }
        },
        "deltaHints": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "path": {
                "type": "string"
              },
              "operation": {
                "enum": [
                  "remove",
                  "set"
                ],
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "operation",
              "path"
            ]
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "conditionKey",
        "deltaHints",
        "description",
        "effect",
        "operation",
        "sources",
        "targetKey",
        "targetKind"
      ]
    },
    "D6": {
      "type": "object",
      "properties": {
        "ownerKey": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "container": {
          "enum": [
            "extensions",
            "facts",
            "inputs"
          ],
          "type": "string"
        },
        "field": {
          "type": "string"
        },
        "presence": {
          "enum": [
            "absent",
            "known",
            "not_applicable",
            "not_provided",
            "present_unknown",
            "unknown"
          ],
          "type": "string"
        },
        "withdrawn": {
          "type": "boolean"
        },
        "valueJson": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "rawText": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "sources": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "root": {
                "enum": [
                  "baseline",
                  "context",
                  "extensionSchema",
                  "input",
                  "referenceTime",
                  "schema",
                  "semantics"
                ],
                "type": "string"
              },
              "pointer": {
                "type": "string"
              },
              "quote": {
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "pointer",
              "root"
            ]
          }
        },
        "semantic": {
          "anyOf": [
            {
              "type": "object",
              "properties": {
                "status": {
                  "enum": [
                    "invalid",
                    "unknown",
                    "valid"
                  ],
                  "type": "string"
                },
                "explanation": {
                  "type": "string"
                },
                "sources": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "properties": {
                      "root": {
                        "enum": [
                          "baseline",
                          "context",
                          "extensionSchema",
                          "input",
                          "referenceTime",
                          "schema",
                          "semantics"
                        ],
                        "type": "string"
                      },
                      "pointer": {
                        "type": "string"
                      },
                      "quote": {
                        "type": "string"
                      }
                    },
                    "additionalProperties": false,
                    "required": [
                      "pointer",
                      "root"
                    ]
                  }
                },
                "dependencies": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "properties": {
                      "field": {
                        "type": "string"
                      },
                      "requires": {
                        "enum": [
                          "presence",
                          "value"
                        ],
                        "type": "string"
                      }
                    },
                    "additionalProperties": false,
                    "required": [
                      "field",
                      "requires"
                    ]
                  }
                }
              },
              "additionalProperties": false,
              "required": [
                "dependencies",
                "explanation",
                "sources",
                "status"
              ]
            },
            {
              "type": "null"
            }
          ]
        }
      },
      "additionalProperties": false,
      "required": [
        "container",
        "field",
        "ownerKey",
        "presence",
        "rawText",
        "semantic",
        "sources",
        "valueJson",
        "withdrawn"
      ]
    },
    "D7": {
      "type": "object",
      "properties": {
        "key": {
          "type": "string"
        },
        "ownerKey": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "fieldTarget": {
          "anyOf": [
            {
              "$ref": "#/definitions/D8"
            },
            {
              "type": "null"
            }
          ]
        },
        "code": {
          "type": "string"
        },
        "category": {
          "enum": [
            "ambiguity",
            "conflict",
            "context",
            "data",
            "missing"
          ],
          "type": "string"
        },
        "message": {
          "type": "string"
        },
        "sources": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "root": {
                "enum": [
                  "baseline",
                  "context",
                  "extensionSchema",
                  "input",
                  "referenceTime",
                  "schema",
                  "semantics"
                ],
                "type": "string"
              },
              "pointer": {
                "type": "string"
              },
              "quote": {
                "type": "string"
              }
            },
            "additionalProperties": false,
            "required": [
              "pointer",
              "root"
            ]
          }
        },
        "candidates": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "key": {
                "type": "string"
              },
              "description": {
                "type": "string"
              },
              "intentKey": {
                "allOf": [
                  {
                    "anyOf": [
                      {
                        "type": "null"
                      },
                      {
                        "type": "string"
                      }
                    ]
                  }
                ]
              },
              "sources": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "root": {
                      "enum": [
                        "baseline",
                        "context",
                        "extensionSchema",
                        "input",
                        "referenceTime",
                        "schema",
                        "semantics"
                      ],
                      "type": "string"
                    },
                    "pointer": {
                      "type": "string"
                    },
                    "quote": {
                      "type": "string"
                    }
                  },
                  "additionalProperties": false,
                  "required": [
                    "pointer",
                    "root"
                  ]
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "description",
              "intentKey",
              "key",
              "sources"
            ]
          }
        },
        "questions": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "key": {
                "pattern": "\\S",
                "type": "string"
              },
              "question": {
                "type": "string"
              },
              "optionKeys": {
                "type": "array",
                "items": {
                  "type": "string"
                }
              }
            },
            "additionalProperties": false,
            "required": [
              "key",
              "optionKeys",
              "question"
            ]
          }
        },
        "clarification": {
          "$ref": "#/definitions/D9"
        }
      },
      "additionalProperties": false,
      "required": [
        "candidates",
        "category",
        "code",
        "fieldTarget",
        "key",
        "message",
        "ownerKey",
        "questions",
        "sources"
      ]
    },
    "D8": {
      "type": "object",
      "properties": {
        "container": {
          "enum": [
            "extensions",
            "facts",
            "inputs"
          ],
          "type": "string"
        },
        "field": {
          "type": "string"
        },
        "path": {
          "type": "string"
        }
      },
      "additionalProperties": false,
      "required": [
        "container",
        "field",
        "path"
      ]
    },
    "D9": {
      "anyOf": [
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "questionKey": {
              "pattern": "\\S",
              "type": "string"
            },
            "target": {
              "$ref": "#/definitions/D10"
            },
            "binding": {
              "$ref": "#/definitions/D12"
            }
          },
          "required": [
            "questionKey",
            "target"
          ]
        },
        {
          "additionalProperties": false,
          "type": "object",
          "properties": {
            "questionKey": {
              "pattern": "\\S",
              "type": "string"
            },
            "target": {
              "type": "object",
              "properties": {
                "kind": {
                  "type": "string",
                  "const": "supplied"
                }
              },
              "additionalProperties": false,
              "required": [
                "kind"
              ]
            },
            "binding": {
              "$ref": "#/definitions/D12"
            }
          },
          "required": [
            "binding",
            "questionKey",
            "target"
          ]
        }
      ]
    },
    "D10": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "field"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "reference"
            },
            "referenceKey": {
              "pattern": "\\S",
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "referenceKey"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "facet"
            },
            "facet": {
              "enum": [
                "action",
                "domain",
                "target"
              ],
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "facet",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "constraint"
            },
            "constraintKey": {
              "pattern": "\\S",
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "constraintKey",
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "proposedValue"
            },
            "owner": {
              "$ref": "#/definitions/D11"
            },
            "label": {
              "pattern": "\\S",
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind",
            "label",
            "owner"
          ]
        }
      ]
    },
    "D11": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "kind": {
              "enum": [
                "intent",
                "root"
              ],
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "kind"
          ]
        },
        {
          "type": "object",
          "properties": {
            "kind": {
              "type": "string",
              "const": "constraint"
            },
            "constraintKey": {
              "pattern": "\\S",
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "constraintKey",
            "kind"
          ]
        }
      ]
    },
    "D12": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "scopeRef": {
          "minLength": 1,
          "type": "string"
        },
        "ref": {
          "minLength": 1,
          "type": "string"
        },
        "revision": {
          "type": "integer",
          "minimum": 1,
          "maximum": 9007199254740991
        }
      },
      "required": [
        "ref",
        "revision",
        "scopeRef"
      ]
    },
    "D13": {
      "additionalProperties": false,
      "type": "object",
      "properties": {
        "kind": {
          "type": "string",
          "const": "answer"
        },
        "scopeRef": {
          "minLength": 1,
          "type": "string"
        },
        "ref": {
          "minLength": 1,
          "type": "string"
        },
        "revision": {
          "type": "integer",
          "minimum": 1,
          "maximum": 9007199254740991
        }
      },
      "required": [
        "kind",
        "ref",
        "revision",
        "scopeRef"
      ]
    },
    "D14": {
      "type": "object",
      "properties": {
        "kind": {
          "enum": [
            "constraint",
            "fact",
            "intent",
            "relation"
          ],
          "type": "string"
        },
        "key": {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                }
              ]
            }
          ]
        },
        "path": {
          "type": "string"
        }
      },
      "additionalProperties": false,
      "required": [
        "key",
        "kind",
        "path"
      ]
    }
  },
  "$schema": "http://json-schema.org/draft-07/schema#"
} as const;
export const EXPRESSION_SCHEMA = {
  "$ref": "#/definitions/D2",
  "definitions": {
    "D0": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "literal"
            },
            "value": {
              "$ref": "#/definitions/D1"
            }
          },
          "additionalProperties": false,
          "required": [
            "type",
            "value"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "input"
            },
            "intentId": {
              "type": "string"
            },
            "path": {
              "type": "string"
            }
          },
          "additionalProperties": false,
          "required": [
            "intentId",
            "path",
            "type"
          ]
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "source"
            },
            "ref": {
              "type": "object",
              "properties": {
                "root": {
                  "enum": [
                    "baseline",
                    "context",
                    "extensionSchema",
                    "input",
                    "referenceTime",
                    "schema",
                    "semantics"
                  ],
                  "type": "string"
                },
                "pointer": {
                  "type": "string"
                },
                "quote": {
                  "type": "string"
                }
              },
              "additionalProperties": false,
              "required": [
                "pointer",
                "root"
              ]
            }
          },
          "additionalProperties": false,
          "required": [
            "ref",
            "type"
          ]
        }
      ]
    },
    "D1": {
      "anyOf": [
        {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D1"
          }
        },
        {
          "type": "object",
          "additionalProperties": {
            "$ref": "#/definitions/D1"
          }
        },
        {
          "allOf": [
            {
              "anyOf": [
                {
                  "type": "null"
                },
                {
                  "type": "string"
                },
                {
                  "type": "number"
                },
                {
                  "type": "boolean"
                }
              ]
            }
          ]
        }
      ]
    },
    "D2": {
      "anyOf": [
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "comparison"
            },
            "left": {
              "$ref": "#/definitions/D0"
            },
            "operator": {
              "enum": [
                "eq",
                "gt",
                "gte",
                "lt",
                "lte",
                "neq"
              ],
              "type": "string"
            },
            "right": {
              "$ref": "#/definitions/D0"
            }
          },
          "additionalProperties": false,
          "required": [
            "left",
            "operator",
            "right",
            "type"
          ]
        },
        {
          "$ref": "#/definitions/D3"
        },
        {
          "type": "object",
          "properties": {
            "type": {
              "type": "string",
              "const": "not"
            },
            "item": {
              "$ref": "#/definitions/D2"
            }
          },
          "additionalProperties": false,
          "required": [
            "item",
            "type"
          ]
        }
      ]
    },
    "D3": {
      "type": "object",
      "properties": {
        "type": {
          "enum": [
            "all",
            "any"
          ],
          "type": "string"
        },
        "items": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/D2"
          }
        }
      },
      "additionalProperties": false,
      "required": [
        "items",
        "type"
      ]
    }
  },
  "$schema": "http://json-schema.org/draft-07/schema#"
} as const;
