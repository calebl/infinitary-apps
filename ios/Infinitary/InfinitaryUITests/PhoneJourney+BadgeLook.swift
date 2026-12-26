import XCTest

/// A picture and the frames of the pager's pill in several states, for a diagnostic branch only.
extension PhoneJourney {
    func testBadgeLook() async throws {
        continueAfterFailure = false
        func arguments(_ language: String, _ size: String) -> [String] {
            ["-AppleLanguages", "(\(language))", "-AppleLocale", language == "en" ? "en_US" : language,
             "-UIPreferredContentSizeCategoryName", "UICTContentSizeCategory\(size)"]
        }
        func look(_ name: String) async throws {
            if name != "en-last-card-dark" {
                // The long card's words are drawn once a card's page is as tall as the screen's middle.
                let loaded = NSPredicate { _, _ in self.app.webViews.allElementsBoundByIndex.contains { $0.frame.height > 350 } }
                XCTAssertEqual(waitForPhonePredicate(loaded, object: nil, timeout: 40), .completed, app.debugDescription)
            }
            try await Task.sleep(for: .seconds(3))
            picture(name)
            func box(_ e: XCUIElement) -> String { e.exists ? "\(e.frame)" : "none" }
            let words = """
            \(name): app \(app.frame) next \(box(app.buttons["next-card"])) previous \(box(app.buttons["previous-card"])) \
            new \(box(app.buttons["card-new"])) '\(app.buttons["card-new"].exists ? app.buttons["card-new"].label : "")' \
            count \(box(app.descendants(matching: .any).matching(identifier: "card-pager").firstMatch)) \
            field \(box(app.textFields["message-box"].firstMatch))
            """
            let note = XCTAttachment(string: words); note.name = "frames-\(name)"; note.lifetime = .keepAlways; add(note)
            print("LOOK \(words)")
        }
        try await launchJoined()
        let looks: [(String, Int, String, String)] = [
            ("en-2new", 3, "en", "L"),
        ]
        var round = 0
        for (name, count, language, size) in looks {
            round += 1
            app.terminate()
            _ = try await home("badge-cards", body: "{\"round\":\(round),\"count\":\(count)}")
            app.launchArguments = arguments(language, size)
            app.launch()
            XCTAssertTrue(app.buttons["card-new"].waitForPresence(timeout: 40), app.debugDescription)
            try await look(name)
            guard name == "en-2new" else { continue }
            _ = try await home("display-dark", budget: displayBudget)
            app.activate()
            try await look("en-2new-dark")
            // The last card shows, so the new ones lie before it and the previous arrow carries the dot.
            tapOnPhone(app.buttons["previous-card"])
            try await look("en-last-card-dark")
            _ = try await home("display-light", budget: displayBudget)
            app.activate()
        }
    }
}
