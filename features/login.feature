Feature: Autenticação de usuário

  Scenario: Login com credenciais válidas
    Given estou na página "login"
    When digito "admin" no elemento "campo usuário"
    And digito "admin123" no elemento "campo senha"
    And clico no elemento "botão entrar"
    Then a url deve conter "produtos"
    And o texto "Estoque de Produtos" deve estar visível

  Scenario: Login usando keyword reutilizável
    When executo a keyword "autenticar como admin"
    Then a url deve conter "produtos"

  Scenario: Exibir erro com credenciais inválidas
    Given estou na página "login"
    When digito "usuario_invalido" no elemento "campo usuário"
    And digito "senha_errada" no elemento "campo senha"
    And clico no elemento "botão entrar"
    Then o texto "Usuário ou senha inválidos" deve estar visível
