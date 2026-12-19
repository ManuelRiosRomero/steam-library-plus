local millennium = require("millennium")

-- ponytail: backend kept as a stub only because the template ships one; all logic is in frontend/.
return {
    on_load = function() millennium.ready() end,
}
