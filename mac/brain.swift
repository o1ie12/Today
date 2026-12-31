import Foundation
#if canImport(FoundationModels)
import FoundationModels
#endif

// Works out what was meant when the plain rules in dashboard.html do not know a sentence.
// This is Apple's own model, already on the Mac (macOS 26 with Apple Intelligence on): no account, no internet, nothing sent.
// It can only pick one action from the list below, and the page decides what that action does.
final class Brain {
    static let actions: [(String, String)] = [
        ("ignore", "the words are not an instruction or question for this app: chatting with someone, thinking out loud, a story, half a sentence"),
        ("open_brief", "the daily brief, report, rundown or summary of the day, or what is going on today"),
        ("ask_shop", "anything about the bakery: sales, orders, bread, money made, what to bake or do there"),
        ("talk", "a question, remark or request said to the assistant that no other action fits: greetings, how they feel, advice about their day, what the assistant thinks"),
        ("open_home", "go to the welcome screen"), ("open_tasks", "see the to-do list, chores, homework"),
        ("open_dates", "see deadlines, calendar, what is coming up"), ("open_progress", "see goals, stats, how I am doing"),
        ("open_notes", "see my notes or memory"), ("open_build", "go to the whiteboard to write, draw or do a worksheet"),
        ("open_personal", "see fun things: basketball scores, movies, shows, books"),
        ("open_journal", "write or record in my journal or diary"), ("open_operations", "see all my projects, or which project needs work"), ("open_fitness", "see the workout or exercise"), ("open_council", "see the judges who argue a decision"),
        ("open_named", "open one task or date by name; detail = its name"), ("start_first", "start on the first task"),
        ("finish_task", "a task is already done; detail = the task"), ("add_task", "something they still have to do, or remind me; detail = the task and any date said"),
        ("next", "next one or skip"), ("previous", "previous one"), ("back", "go back"), ("close", "close or cancel this"), ("undo", "undo the last change, that was a mistake"),
        ("scroll_down", "see further down"), ("scroll_up", "see further up"),
        ("dark", "switch to dark because the screen is too bright"), ("light", "switch to light because the screen is too dark"), ("colour", "change the app colour; detail = blue, sage, lavender, peach, graphite or mono"),
        ("settings", "open settings"), ("stop_listening", "stop listening to me"),
        ("ask_time", "what time or day it is"), ("ask_plan", "what to do now or next"), ("ask_schedule", "what is planned; detail = today or tomorrow"),
        ("ask_when", "when something is, or how long is left; detail = its name"), ("search_notes", "find something in my notes; detail = what to find"),
    ]
    static let rules = """
        You turn what someone said out loud into one action for their planning app. \
        Speech recognition makes mistakes, so go by what they most likely meant. \
        Pick ignore when they are talking to another person, telling a story or giving an opinion about something else.

        Actions:

        """ + actions.map { "\($0.0): \($0.1)" }.joined(separator: "\n") + "\n\nExamples:\n" + """
        "I want to scribble something down" action open_build
        "let me write about today" action open_journal
        "which of my projects is falling behind" action open_operations
        "can you pull up my brief for the day" action open_brief
        "catch me up" action open_brief
        "give me the rundown" action open_brief
        "how did the bread do" action ask_shop
        "did we make any money" action ask_shop
        "I am so tired today" action talk
        "which one should I do first and why" action talk
        "do you think I have time for a nap" action talk
        "I finished my math" action finish_task, detail math
        "I have to hand in the form by Monday" action add_task, detail hand in the form by Monday
        "I should call grandma on Friday" action add_task, detail call grandma on Friday
        "when is the dentist" action ask_when, detail dentist
        "how long until the trip" action ask_when, detail trip
        "what did I say about the camera" action search_notes, detail camera
        "I do not know what to do" action ask_plan
        "what have I got tomorrow" action ask_schedule, detail tomorrow
        "my eyes hurt from this white" action dark
        "I can not see anything it is so black" action light
        "dad I am coming" action ignore
        "yeah I told him that yesterday" action ignore
        "she thinks the movie was great" action ignore
        """
    private var waiting: Any?

    var ready: Bool {
        #if canImport(FoundationModels)
        if #available(macOS 26.0, *), case .available = SystemLanguageModel.default.availability { return true }
        #endif
        return false
    }

    // The first answer after a while is slow because the model has to load, so load it when listening starts
    func warm() {
        #if canImport(FoundationModels)
        if #available(macOS 26.0, *), ready, waiting == nil {
            let s = LanguageModelSession(instructions: Brain.rules)
            s.prewarm(); waiting = s
        }
        #endif
    }

    func read(_ words: String, place: String, done: @escaping (String, String) -> Void) {
        #if canImport(FoundationModels)
        if #available(macOS 26.0, *), ready {
            warm()
            let s = waiting as! LanguageModelSession
            waiting = nil                                // each sentence gets a clean start
            Task { @MainActor in
                do {
                    let pick = DynamicGenerationSchema(name: "Action", anyOf: Brain.actions.map { $0.0 })
                    let root = DynamicGenerationSchema(name: "Order", properties: [
                        .init(name: "action", schema: pick), .init(name: "detail", schema: DynamicGenerationSchema(type: String.self), isOptional: true)])
                    let schema = try GenerationSchema(root: root, dependencies: [])
                    let r = try await s.respond(to: "\"\(words)\"", schema: schema, includeSchemaInPrompt: false,
                                                options: GenerationOptions(sampling: .greedy, maximumResponseTokens: 60))
                    done(try r.content.value(String.self, forProperty: "action"), (try? r.content.value(String.self, forProperty: "detail")) ?? "")
                } catch { if getenv("BRAIN_LOG") != nil { print("   error:", String(describing: error).prefix(300)) }; done("none", "") }
                self.warm()
            }
            return
        }
        #endif
        done("none", "")
    }

    // A reply in its own words, only about the facts the page hands over. The page checks every number in it before it is shown.
    func chat(_ words: String, facts: String, before: String, done: @escaping (String) -> Void) {
        #if canImport(FoundationModels)
        if #available(macOS 26.0, *), ready {
            let s = LanguageModelSession(instructions: """
                You are the assistant inside someone's planning app. Your answer appears as text on the screen, so reply in one or two short plain sentences, at most 35 words. \
                Be calm, warm and direct, like a good chief of staff. No lists, no emoji, no exclamation marks, no questions back unless you need one.
                Use only the facts below. Never invent a task, date, number, person or event. If the facts do not hold the answer, say you do not have that. \
                This reply only talks: never say you did something, will do something or will remind them. Tasks listed as left are not finished. \
                If they ask you to email, text, call, buy or book something, say you cannot do that from here. \
                If they are tired or unsure, suggest the smallest useful next step from their tasks. If they ask whether there is time, compare the work with the free time. \
                If they ask why, point to the closest deadline. \
                Only for homework answers or general knowledge, say that is one for Claude.

                Facts:
                \(facts)
                """)
            Task { @MainActor in
                let ask = before.isEmpty ? words : "Earlier:\n\(before)\n\nNow they say: \(words)"
                let r = try? await s.respond(to: ask, options: GenerationOptions(sampling: .greedy, maximumResponseTokens: 90))
                done(r?.content.trimmingCharacters(in: .whitespacesAndNewlines) ?? "")
            }
            return
        }
        #endif
        done("")
    }
}
