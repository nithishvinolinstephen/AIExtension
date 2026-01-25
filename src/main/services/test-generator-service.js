/**
 * Test Generator Service - Generates test code from captured DOM elements
 * Supports multiple languages and test frameworks
 */
class TestGeneratorService {
    constructor() {
        this.language = 'JAVA';
        this.framework = 'SELENIUM';
        this.pageObjectPattern = false;
    }

    /**
     * Generate test code from scenarios
     * @param {Array} scenarios - Test scenarios from DOM capture
     * @param {Object} options - Generation options
     * @returns {string} Generated test code
     */
    generateTestCode(scenarios, options = {}) {
        try {
            this.language = options.language || 'JAVA';
            this.framework = options.framework || 'SELENIUM';
            this.pageObjectPattern = options.pageObjectPattern || false;

            console.log(`[TestGeneratorService] Generating ${this.framework} tests in ${this.language}`);

            let code = '';

            if (this.framework === 'SELENIUM' && this.language === 'JAVA') {
                code = this.generateSeleniumJava(scenarios, options);
            } else if (this.framework === 'CUCUMBER' && this.language === 'JAVA') {
                code = this.generateCucumberJava(scenarios, options);
            } else if (this.language === 'PYTHON') {
                code = this.generatePython(scenarios, options);
            } else {
                code = this.generateGenericTest(scenarios);
            }

            return code;
        } catch (error) {
            console.error('[TestGeneratorService] Error generating test code:', error);
            throw error;
        }
    }

    /**
     * Generate Selenium Java test code
     */
    generateSeleniumJava(scenarios, options) {
        const className = options.className || 'GeneratedTest';
        const url = options.url || 'https://example.com';

        let code = `package com.testleaf.automation;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.openqa.selenium.support.ui.ExpectedConditions;
import java.time.Duration;
import org.testng.annotations.*;
import org.testng.Assert;

/**
 * Auto-generated Selenium Test Class
 * Generated from DOM capture on ${new Date().toISOString()}
 */
public class ${className} {
    private WebDriver driver;
    private WebDriverWait wait;

    @BeforeClass
    public void setUp() {
        // Initialize WebDriver
        driver = new ChromeDriver();
        wait = new WebDriverWait(driver, Duration.ofSeconds(10));
    }

    @AfterClass
    public void tearDown() {
        if (driver != null) {
            driver.quit();
        }
    }

`;

        // Generate test methods for each scenario
        scenarios.forEach((scenario, index) => {
            code += this.generateSeleniumTestMethod(scenario, index);
            code += '\n\n';
        });

        code += `}`;

        return code;
    }

    /**
     * Generate individual Selenium test method
     */
    generateSeleniumTestMethod(scenario, index) {
        const methodName = `test${scenario.testType.split('_').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join('')}${index + 1}`;
        const xpath = scenario.xpath || '//element';

        let method = `    @Test
    public void ${methodName}() {
        try {
            // Navigate to page
            driver.navigate().to("https://example.com");
            
            // ${scenario.testType}
            System.out.println("Starting test: ${methodName}");

`;

        // Add test steps
        scenario.testSteps.forEach(step => {
            method += `            // ${step}\n`;
        });

        method += `
            // Locate element using XPath
            WebElement element = wait.until(
                ExpectedConditions.presenceOfElementLocated(By.xpath("${xpath}"))
            );

            // Verify element is visible and enabled
`;

        // Add assertions
        scenario.assertions.forEach(assertion => {
            method += `            // Assert: ${assertion}\n`;
            method += `            Assert.assertTrue(element.isDisplayed(), "${assertion}");\n`;
        });

        method += `
            System.out.println("✓ Test passed: ${methodName}");
        } catch (Exception e) {
            System.out.println("✗ Test failed: " + e.getMessage());
            throw new AssertionError("Test failed: " + e.getMessage());
        }
    }`;

        return method;
    }

    /**
     * Generate Cucumber Feature file
     */
    generateCucumberJava(scenarios, options) {
        const featureName = options.featureName || 'Generated Feature';
        let feature = `Feature: ${featureName}
  Scenario: Auto-generated test scenario
    Given I navigate to the application
`;

        scenarios.forEach(scenario => {
            feature += `    When I interact with ${scenario.testType}\n`;
            scenario.testSteps.forEach(step => {
                feature += `      And ${step}\n`;
            });
            scenario.assertions.forEach(assertion => {
                feature += `    Then ${assertion}\n`;
            });
        });

        return feature;
    }

    /**
     * Generate Python test code
     */
    generatePython(scenarios, options) {
        const className = options.className || 'GeneratedTest';

        let code = `import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.select import Select
import time

class ${className}:
    """
    Auto-generated Python Selenium Tests
    Generated from DOM capture on ${new Date().toISOString()}
    """
    
    @pytest.fixture(autouse=True)
    def setup_teardown(self):
        """Setup and teardown test environment"""
        self.driver = webdriver.Chrome()
        self.wait = WebDriverWait(self.driver, 10)
        yield
        self.driver.quit()

`;

        scenarios.forEach((scenario, index) => {
            const methodName = `test_${scenario.testType.toLowerCase()}_${index + 1}`;
            const xpath = scenario.xpath || '//element';

            code += `    def ${methodName}(self):\n`;
            code += `        """Test: ${scenario.testType}"""\n`;
            code += `        try:\n`;
            code += `            # Navigate to application\n`;
            code += `            self.driver.navigate().to("https://example.com")\n\n`;

            scenario.testSteps.forEach(step => {
                code += `            # ${step}\n`;
            });

            code += `
            # Locate element
            element = self.wait.until(
                EC.presence_of_element_located((By.XPATH, "${xpath}"))
            )
            
            # Verify element
            assert element.is_displayed()
            assert element.is_enabled()
            
            print(f"✓ Test passed: ${methodName}")
        except Exception as e:
            print(f"✗ Test failed: {str(e)}")
            raise

`;
        });

        return code;
    }

    /**
     * Generate generic test template
     */
    generateGenericTest(scenarios) {
        let code = `// Auto-generated Test Suite
// Generated on ${new Date().toISOString()}

TEST SUITE: Automated Tests

`;

        scenarios.forEach((scenario, index) => {
            code += `TEST CASE ${index + 1}: ${scenario.testType}
  Element: ${scenario.element}
  
  Steps:
`;
            scenario.testSteps.forEach(step => {
                code += `    1. ${step}\n`;
            });

            code += `
  Assertions:
`;
            scenario.assertions.forEach(assertion => {
                code += `    • ${assertion}\n`;
            });

            code += `
---

`;
        });

        return code;
    }

    /**
     * Export test code to file format
     */
    exportAsFile(code, format = 'txt') {
        try {
            if (format === 'feature') {
                return {
                    filename: 'GeneratedTests.feature',
                    content: code,
                    mimeType: 'text/plain'
                };
            } else if (format === 'java') {
                return {
                    filename: 'GeneratedTest.java',
                    content: code,
                    mimeType: 'text/x-java-source'
                };
            } else if (format === 'python') {
                return {
                    filename: 'generated_test.py',
                    content: code,
                    mimeType: 'text/x-python'
                };
            } else {
                return {
                    filename: 'GeneratedTests.txt',
                    content: code,
                    mimeType: 'text/plain'
                };
            }
        } catch (error) {
            console.error('[TestGeneratorService] Error exporting file:', error);
            throw error;
        }
    }

    /**
     * Get available languages
     */
    getAvailableLanguages() {
        return ['JAVA', 'PYTHON', 'JAVASCRIPT', 'C#'];
    }

    /**
     * Get available frameworks
     */
    getAvailableFrameworks() {
        return ['SELENIUM', 'CUCUMBER', 'TESTNG', 'PYTEST'];
    }
}

module.exports = TestGeneratorService;
